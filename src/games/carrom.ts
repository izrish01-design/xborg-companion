import { type AppState, clampStat, saveState } from '../core/state.ts';
import { playSfx } from '../core/sfx.ts';
import { bindXborgHud, renderXborgHudHtml } from './xborgHud.ts';

interface Piece {
  id: string;
  kind: 'striker' | 'white' | 'black' | 'queen';
  x: number; y: number; vx: number; vy: number; r: number; alive: boolean;
}

const SIZE = 400;
const PAD = 22;
const POCKET_R = 19;
const POCKETS = [
  { x: PAD + 6, y: PAD + 6 },
  { x: SIZE - PAD - 6, y: PAD + 6 },
  { x: PAD + 6, y: SIZE - PAD - 6 },
  { x: SIZE - PAD - 6, y: SIZE - PAD - 6 },
];

export function renderCarrom(
  container: HTMLElement,
  state: AppState,
  onBack: () => void,
  onStateChange: () => void
): () => void {
  let turn: 'player' | 'bot' = 'player';
  let phase: 'aim' | 'moving' | 'done' = 'aim';
  let playerScore = 0;
  let botScore = 0;
  let strikerX = SIZE / 2;
  let dragging = false;
  let dragX = 0;
  let dragY = 0;
  let rafId = 0;
  let botTimer = 0;
  let pocketedThisTurn = 0;
  let fouledThisTurn = false;
  let pieces: Piece[] = [];

  function initPieces() {
    pieces = [
      { id: 's', kind: 'striker', x: SIZE / 2, y: SIZE - 68, vx: 0, vy: 0, r: 14, alive: true },
      { id: 'q', kind: 'queen', x: SIZE / 2, y: SIZE / 2, vx: 0, vy: 0, r: 11, alive: true },
    ];
    for (let i = 0; i < 6; i++) {
      const ang = (Math.PI * 2 * i) / 6;
      pieces.push({
        id: `p${i}`,
        kind: i % 2 === 0 ? 'white' : 'black',
        x: SIZE / 2 + Math.cos(ang) * 26,
        y: SIZE / 2 + Math.sin(ang) * 26,
        vx: 0, vy: 0, r: 11, alive: true,
      });
    }
    turn = 'player';
    phase = 'aim';
    playerScore = 0;
    botScore = 0;
    strikerX = SIZE / 2;
    pocketedThisTurn = 0;
    fouledThisTurn = false;
  }

  container.innerHTML = `
    <div class="game-stage">
      <div class="game-header">
        <button class="btn" id="cr-back">← Kembali</button>
        <strong class="font-display">🎯 Carrom Meja</strong>
        <button class="btn" id="cr-reset">Ulang</button>
      </div>
      ${renderXborgHudHtml(state, 'Tarik striker biru ke belakang & lepas! Kejar Queen merah (+3)!')}
      <div class="game-score-bar">
        <span id="cr-turn">Giliran: Kau</span>
        <span id="cr-score">Kau: 0 | X.Borg: 0</span>
      </div>
      <canvas class="board-canvas" id="cr-canvas" width="${SIZE}" height="${SIZE}"></canvas>
      <div class="field" style="gap:2px;">
        <label for="cr-slider" style="font-size:12px;">Geser Posisi Striker</label>
        <input id="cr-slider" type="range" min="72" max="${SIZE - 72}" value="${SIZE / 2}" style="width:100%;min-height:44px;" />
      </div>
    </div>
  `;

  const hud = bindXborgHud(container);
  const canvas = container.querySelector<HTMLCanvasElement>('#cr-canvas')!;
  const ctx = canvas.getContext('2d')!;
  const turnEl = container.querySelector<HTMLElement>('#cr-turn')!;
  const scoreEl = container.querySelector<HTMLElement>('#cr-score')!;
  const slider = container.querySelector<HTMLInputElement>('#cr-slider')!;

  initPieces();

  function getStriker(): Piece {
    return pieces[0];
  }

  function resetStrikerForTurn() {
    const s = getStriker();
    s.alive = true;
    s.vx = 0;
    s.vy = 0;
    s.x = turn === 'player' ? strikerX : SIZE / 2;
    s.y = turn === 'player' ? SIZE - 68 : 68;
  }

  function stepPhysics() {
    let anyMoving = false;
    for (const p of pieces) {
      if (!p.alive) continue;
      p.x += p.vx;
      p.y += p.vy;
      p.vx *= 0.975;
      p.vy *= 0.975;
      if (Math.hypot(p.vx, p.vy) < 0.08) {
        p.vx = 0;
        p.vy = 0;
      } else {
        anyMoving = true;
      }

      const min = PAD + p.r;
      const max = SIZE - PAD - p.r;
      if (p.x < min) { p.x = min; p.vx = -p.vx * 0.85; playSfx('clack', state.sound); }
      if (p.x > max) { p.x = max; p.vx = -p.vx * 0.85; playSfx('clack', state.sound); }
      if (p.y < min) { p.y = min; p.vy = -p.vy * 0.85; playSfx('clack', state.sound); }
      if (p.y > max) { p.y = max; p.vy = -p.vy * 0.85; playSfx('clack', state.sound); }

      for (const pk of POCKETS) {
        if (Math.hypot(p.x - pk.x, p.y - pk.y) < POCKET_R) {
          p.alive = false;
          p.vx = 0;
          p.vy = 0;
          playSfx('move', state.sound);
          if (p.kind === 'striker') {
            fouledThisTurn = true;
            if (turn === 'player') {
              playerScore = Math.max(0, playerScore - 1);
              hud.react('yes', 'YES! Haha striker kau masuk lubang! Foul!');
            } else {
              botScore = Math.max(0, botScore - 1);
              hud.react('aloo', 'Aloo!! Striker aku pulak masuk lubang!');
            }
          } else {
            const pts = p.kind === 'queen' ? 3 : 1;
            if (turn === 'player') {
              playerScore += pts;
              hud.react('aloo', p.kind === 'queen' ? 'Aloo! Kau sapu Queen merah?! Padu!' : 'Eh masuk pulak! Main lagi!');
            } else {
              botScore += pts;
              hud.react('yes', p.kind === 'queen' ? 'YESSS! 🔥 Queen merah milik aku!' : 'YES! Masuk tepat!');
            }
            pocketedThisTurn += 1;
          }
          break;
        }
      }
    }

    for (let i = 0; i < pieces.length; i++) {
      const a = pieces[i];
      if (!a.alive) continue;
      for (let j = i + 1; j < pieces.length; j++) {
        const b = pieces[j];
        if (!b.alive) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy);
        const minDist = a.r + b.r;
        if (dist > 0 && dist < minDist) {
          const nx = dx / dist;
          const ny = dy / dist;
          const overlap = (minDist - dist) / 2;
          a.x -= nx * overlap; a.y -= ny * overlap;
          b.x += nx * overlap; b.y += ny * overlap;
          const rvx = b.vx - a.vx;
          const rvy = b.vy - a.vy;
          const velAlong = rvx * nx + rvy * ny;
          if (velAlong < 0) {
            const imp = -velAlong * 0.92;
            a.vx -= imp * nx; a.vy -= imp * ny;
            b.vx += imp * nx; b.vy += imp * ny;
            if (Math.abs(velAlong) > 0.6) playSfx('clack', state.sound);
          }
        }
      }
    }

    if (phase === 'moving' && !anyMoving) {
      const remaining = pieces.filter((p) => p.kind !== 'striker' && p.alive).length;
      scoreEl.textContent = `Kau: ${playerScore} | X.Borg: ${botScore}`;

      if (remaining === 0) {
        phase = 'done';
        if (playerScore >= botScore) {
          state.coins += 30;
          state.wins.carrom = (state.wins.carrom || 0) + 1;
          state.mood = clampStat(state.mood + 8);
          playSfx('win', state.sound);
          hud.react('aloo', `Aloo! Kau menang Carrom (${playerScore}-${botScore})! +30 🪙!`);
        } else {
          state.mood = clampStat(state.mood + 10);
          playSfx('lose', state.sound);
          hud.react('yes', `YESSS! 🔥 Aku raja Carrom (${botScore}-${playerScore})!`);
        }
        saveState(state);
        onStateChange();
        return;
      }

      if (pocketedThisTurn === 0 || fouledThisTurn) {
        turn = turn === 'player' ? 'bot' : 'player';
      }
      pocketedThisTurn = 0;
      fouledThisTurn = false;
      resetStrikerForTurn();

      if (turn === 'bot') {
        phase = 'aim';
        turnEl.textContent = 'Giliran: X.Borg';
        hud.react('idle', 'Kejap, aku tengah aim tajam ni...');
        botTimer = window.setTimeout(botShoot, 650);
      } else {
        phase = 'aim';
        turnEl.textContent = 'Giliran: Kau';
      }
    }
  }

  function botShoot() {
    if (phase !== 'aim' || turn !== 'bot') return;
    const targets = pieces.filter((p) => p.kind !== 'striker' && p.alive);
    if (!targets.length) return;
    const target = targets[Math.floor(Math.random() * targets.length)];
    const s = getStriker();
    s.x = Math.max(72, Math.min(SIZE - 72, target.x + (Math.random() - 0.5) * 34));
    s.y = 68;
    const dx = target.x - s.x;
    const dy = target.y - s.y;
    const dist = Math.hypot(dx, dy) || 1;
    const power = 9.5 + Math.random() * 4;
    s.vx = (dx / dist) * power;
    s.vy = (dy / dist) * power;
    phase = 'moving';
    playSfx('clack', state.sound);
  }

  function draw() {
    ctx.clearRect(0, 0, SIZE, SIZE);
    // Wooden frame + riveted metal corner brackets (matches Karom mockup!)
    ctx.fillStyle = '#7A4624';
    ctx.fillRect(0, 0, SIZE, SIZE);
    ctx.fillStyle = '#EED4AE';
    ctx.fillRect(PAD, PAD, SIZE - PAD * 2, SIZE - PAD * 2);
    ctx.fillStyle = '#6B7B8C';
    const br = 36;
    ctx.fillRect(0, 0, br, br);
    ctx.fillRect(SIZE - br, 0, br, br);
    ctx.fillRect(0, SIZE - br, br, br);
    ctx.fillRect(SIZE - br, SIZE - br, br, br);

    // Baselines with red circles
    ctx.strokeStyle = '#3B281A';
    ctx.lineWidth = 2;
    ctx.strokeRect(64, 60, SIZE - 128, 16);
    ctx.strokeRect(64, SIZE - 76, SIZE - 128, 16);
    for (const [cx, cy] of [[64,68],[SIZE-64,68],[64,SIZE-68],[SIZE-64,SIZE-68]]) {
      ctx.fillStyle = '#C93838';
      ctx.beginPath(); ctx.arc(cx, cy, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }

    // Center 8-point compass rose
    ctx.beginPath(); ctx.arc(SIZE / 2, SIZE / 2, 46, 0, Math.PI * 2); ctx.stroke();
    for (let k = 0; k < 8; k++) {
      const a = (Math.PI * k) / 4;
      ctx.fillStyle = k % 2 === 0 ? '#C93838' : '#3B281A';
      ctx.beginPath();
      ctx.moveTo(SIZE / 2, SIZE / 2);
      ctx.lineTo(SIZE / 2 + Math.cos(a) * 44, SIZE / 2 + Math.sin(a) * 44);
      ctx.lineTo(SIZE / 2 + Math.cos(a + 0.28) * 14, SIZE / 2 + Math.sin(a + 0.28) * 14);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#C93838';
    ctx.beginPath(); ctx.arc(SIZE / 2, SIZE / 2, 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    for (const pk of POCKETS) {
      ctx.fillStyle = '#3B2F2F';
      ctx.beginPath();
      ctx.arc(pk.x, pk.y, POCKET_R, 0, Math.PI * 2);
      ctx.fill();
    }

    const s = getStriker();
    if (dragging && phase === 'aim' && turn === 'player') {
      const dx = s.x - dragX;
      const dy = s.y - dragY;
      ctx.strokeStyle = '#F26B6B';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(s.x + dx * 1.4, s.y + dy * 1.4);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    for (const p of pieces) {
      if (!p.alive) continue;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle =
        p.kind === 'striker' ? '#5BB8E8'
          : p.kind === 'queen' ? '#F26B6B'
            : p.kind === 'white' ? '#FFFDF9' : '#3B2F2F';
      ctx.fill();
      ctx.strokeStyle = p.kind === 'white' ? '#B58958' : '#FFFFFF';
      ctx.lineWidth = 2.2;
      ctx.stroke();
    }
  }

  function loop() {
    if (phase === 'moving') stepPhysics();
    draw();
    rafId = requestAnimationFrame(loop);
  }
  rafId = requestAnimationFrame(loop);

  function toBoardCoords(e: PointerEvent) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * SIZE,
      y: ((e.clientY - rect.top) / rect.height) * SIZE,
    };
  }

  canvas.addEventListener('pointerdown', (e) => {
    if (phase !== 'aim' || turn !== 'player') return;
    const pt = toBoardCoords(e);
    const s = getStriker();
    if (Math.hypot(pt.x - s.x, pt.y - s.y) < 44) {
      dragging = true;
      dragX = pt.x;
      dragY = pt.y;
      canvas.setPointerCapture(e.pointerId);
    }
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const pt = toBoardCoords(e);
    dragX = pt.x;
    dragY = pt.y;
  });
  canvas.addEventListener('pointercancel', () => { dragging = false; });
  canvas.addEventListener('pointerup', () => {
    if (!dragging) return;
    dragging = false;
    const s = getStriker();
    const dx = s.x - dragX;
    const dy = s.y - dragY;
    const dist = Math.hypot(dx, dy);
    if (dist < 10) return;
    const power = Math.min(15, dist * 0.16);
    s.vx = (dx / dist) * power;
    s.vy = (dy / dist) * power;
    phase = 'moving';
    playSfx('clack', state.sound);
  });

  slider.addEventListener('input', () => {
    strikerX = Number(slider.value);
    if (phase === 'aim' && turn === 'player') getStriker().x = strikerX;
  });

  container.querySelector('#cr-reset')?.addEventListener('click', () => {
    clearTimeout(botTimer);
    initPieces();
    slider.value = String(SIZE / 2);
    scoreEl.textContent = 'Kau: 0 | X.Borg: 0';
    turnEl.textContent = 'Giliran: Kau';
    hud.react('yes', 'Papan baru! Jom lawan Carrom!');
  });
  container.querySelector('#cr-back')?.addEventListener('click', () => {
    clearTimeout(botTimer);
    onBack();
  });

  return () => {
    cancelAnimationFrame(rafId);
    clearTimeout(botTimer);
  };
}
