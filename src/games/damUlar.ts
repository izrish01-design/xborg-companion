import { type AppState, clampStat, saveState } from '../core/state.ts';
import { playSfx } from '../core/sfx.ts';
import { bindXborgHud, renderXborgHudHtml } from './xborgHud.ts';

export const LADDERS: Record<number, number> = {
  4: 25, 13: 46, 33: 49, 42: 63, 50: 69, 62: 81, 74: 92,
};

export const SNAKES: Record<number, number> = {
  27: 5, 40: 3, 43: 18, 54: 31, 66: 45, 76: 58, 89: 53, 99: 41,
};

export function tileToCoords(tile: number, size: number): { x: number; y: number } {
  const t = Math.max(1, Math.min(100, tile)) - 1;
  const row = Math.floor(t / 10);
  const colInRow = t % 10;
  const col = row % 2 === 0 ? colInRow : 9 - colInRow;
  const cell = size / 10;
  return {
    x: col * cell + cell / 2,
    y: (9 - row) * cell + cell / 2,
  };
}

export function resolveDamUlarMove(pos: number, roll: number): { next: number; event: 'normal' | 'ladder' | 'snake' | 'bounce' } {
  if (pos + roll > 100) return { next: pos, event: 'bounce' };
  const landed = pos + roll;
  if (LADDERS[landed]) return { next: LADDERS[landed], event: 'ladder' };
  if (SNAKES[landed]) return { next: SNAKES[landed], event: 'snake' };
  return { next: landed, event: 'normal' };
}

export function renderDamUlar(
  container: HTMLElement,
  state: AppState,
  onBack: () => void,
  onStateChange: () => void
): () => void {
  let playerPos = 1;
  let botPos = 1;
  let turn: 'player' | 'bot' = 'player';
  let rolling = false;
  let gameOver = false;
  let timerId = 0;

  container.innerHTML = `
    <div class="game-stage">
      <div class="game-header">
        <button class="btn" id="du-back">← Kembali</button>
        <strong class="font-display">🐍 Dam Ular</strong>
        <button class="btn" id="du-reset">Ulang</button>
      </div>
      ${renderXborgHudHtml(state, 'Jom lumba ke petak 100! Kau baling dadu dulu!')}
      <div class="game-score-bar">
        <span id="du-dice">Dadu: —</span>
        <span id="du-pos">Kau: 1 | X.Borg: 1</span>
      </div>
      <canvas class="board-canvas" id="du-canvas" width="420" height="420"></canvas>
      <button class="btn btn-primary" id="du-roll" style="width:100%;font-size:16px;">🎲 Baling Dadu</button>
    </div>
  `;

  const hud = bindXborgHud(container);
  const canvas = container.querySelector<HTMLCanvasElement>('#du-canvas')!;
  const ctx = canvas.getContext('2d')!;
  const diceEl = container.querySelector<HTMLElement>('#du-dice')!;
  const posEl = container.querySelector<HTMLElement>('#du-pos')!;
  const rollBtn = container.querySelector<HTMLButtonElement>('#du-roll')!;

  const CELL_PALETTE = ['#D94A4A', '#EBB434', '#3D8AC7', '#4A9E5C', '#8858A8'];

  function draw() {
    const s = canvas.width;
    const cell = s / 10;
    ctx.clearRect(0, 0, s, s);

    for (let r = 0; r < 10; r++) {
      for (let c = 0; c < 10; c++) {
        const boardRow = 9 - r;
        const num = boardRow % 2 === 0 ? boardRow * 10 + c + 1 : boardRow * 10 + (9 - c) + 1;
        ctx.fillStyle = CELL_PALETTE[(r * 2 + c) % CELL_PALETTE.length];
        ctx.fillRect(c * cell, r * cell, cell, cell);
        ctx.strokeStyle = '#232931';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(c * cell, r * cell, cell, cell);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 11px Silkscreen, monospace';
        ctx.fillText(String(num), c * cell + 3, r * cell + 14);
      }
    }

    // Cozy wooden ladders
    Object.entries(LADDERS).forEach(([a, b]) => {
      const p1 = tileToCoords(Number(a), s);
      const p2 = tileToCoords(b, s);
      const dx = p2.x - p1.x;
      const dy = p2.y - p1.y;
      const len = Math.hypot(dx, dy) || 1;
      const nx = (-dy / len) * 5.5;
      const ny = (dx / len) * 5.5;
      ctx.strokeStyle = '#B57B44';
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(p1.x + nx, p1.y + ny); ctx.lineTo(p2.x + nx, p2.y + ny);
      ctx.moveTo(p1.x - nx, p1.y - ny); ctx.lineTo(p2.x - nx, p2.y - ny);
      ctx.stroke();
      const rungs = Math.max(3, Math.floor(len / 17));
      ctx.lineWidth = 2.2;
      for (let i = 1; i < rungs; i++) {
        const t = i / rungs;
        const rx = p1.x + dx * t;
        const ry = p1.y + dy * t;
        ctx.beginPath();
        ctx.moveTo(rx + nx, ry + ny);
        ctx.lineTo(rx - nx, ry - ny);
        ctx.stroke();
      }
    });

    // Cute pastel snakes
    Object.entries(SNAKES).forEach(([a, b]) => {
      const p1 = tileToCoords(Number(a), s);
      const p2 = tileToCoords(b, s);
      const mx = (p1.x + p2.x) / 2 + 18;
      const my = (p1.y + p2.y) / 2 - 14;
      ctx.strokeStyle = '#5CC5A7';
      ctx.lineWidth = 6.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.quadraticCurveTo(mx, my, p2.x, p2.y);
      ctx.stroke();
      ctx.fillStyle = '#3EA287';
      ctx.beginPath();
      ctx.arc(p1.x, p1.y, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(p1.x - 2, p1.y - 1.5, 1.8, 0, Math.PI * 2);
      ctx.arc(p1.x + 2, p1.y - 1.5, 1.8, 0, Math.PI * 2);
      ctx.fill();
    });

    const pp = tileToCoords(playerPos, s);
    const bp = tileToCoords(botPos, s);
    const same = playerPos === botPos;
    drawToken(pp.x - (same ? 7 : 0), pp.y, '#5BB8E8', 'K');
    drawToken(bp.x + (same ? 7 : 0), bp.y, '#F26B6B', 'X');
    posEl.textContent = `Kau: ${playerPos} | X.Borg: ${botPos}`;
  }

  function drawToken(x: number, y: number, color: string, label: string) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 11px Fredoka, system-ui';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x, y + 0.5);
    ctx.textAlign = 'start';
    ctx.textBaseline = 'alphabetic';
  }

  function doTurn(who: 'player' | 'bot') {
    if (gameOver) return;
    rolling = true;
    rollBtn.disabled = true;
    playSfx('dice', state.sound);

    const roll = Math.floor(Math.random() * 6) + 1;
    const current = who === 'player' ? playerPos : botPos;
    const { next, event } = resolveDamUlarMove(current, roll);

    if (who === 'player') playerPos = next;
    else botPos = next;

    diceEl.textContent = `${who === 'player' ? 'Kau' : 'X.Borg'} baling: 🎲 ${roll}`;
    draw();

    if (next === 100) {
      gameOver = true;
      rolling = false;
      if (who === 'player') {
        state.coins += 25;
        state.wins['dam-ular'] = (state.wins['dam-ular'] || 0) + 1;
        state.mood = clampStat(state.mood + 8);
        playSfx('win', state.sound);
        hud.react('aloo', 'Aloo! Kau menang Dam Ular! Nah +25 🪙!');
      } else {
        state.mood = clampStat(state.mood + 10);
        playSfx('lose', state.sound);
        hud.react('yes', 'YESSS! 🔥 Aku sampai 100 dulu! Rematch?');
      }
      saveState(state);
      onStateChange();
      return;
    }

    if (who === 'player') {
      if (event === 'ladder') hud.react('aloo', 'Aloo! Kau naik tangga tinggi sangat! 🪜');
      else if (event === 'snake') hud.react('yes', 'YESSS! Haha kena patuk ular! 🐍');
      else if (event === 'bounce') hud.react('yes', 'Hehe terlebih 100! Giliran aku!');
      else hud.react('idle', `Hmm kau dapat ${roll}... giliran aku pula!`);

      turn = 'bot';
      timerId = window.setTimeout(() => doTurn('bot'), 720);
    } else {
      if (event === 'ladder') hud.react('yes', 'YESSS! Aku naik tangga! Laju gila! 🪜');
      else if (event === 'snake') hud.react('aloo', 'Aloo!! Ular gigit kaki aku! 🐍');
      else hud.react('idle', `Aku dapat ${roll}. Giliran kau baling!`);

      turn = 'player';
      rolling = false;
      rollBtn.disabled = false;
    }
  }

  rollBtn.addEventListener('click', () => {
    if (rolling || gameOver || turn !== 'player') return;
    doTurn('player');
  });

  container.querySelector('#du-reset')?.addEventListener('click', () => {
    clearTimeout(timerId);
    playerPos = 1;
    botPos = 1;
    turn = 'player';
    rolling = false;
    gameOver = false;
    rollBtn.disabled = false;
    diceEl.textContent = 'Dadu: —';
    hud.react('yes', 'Pusingan baru! Kali ni aku menang!');
    draw();
  });

  container.querySelector('#du-back')?.addEventListener('click', () => {
    clearTimeout(timerId);
    onBack();
  });

  draw();
  return () => clearTimeout(timerId);
}
