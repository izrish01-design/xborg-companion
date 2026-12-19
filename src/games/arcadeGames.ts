import { type AppState, clampStat, saveState } from '../core/state.ts';
import { playSfx } from '../core/sfx.ts';
import { bindXborgHud, renderXborgHudHtml } from './xborgHud.ts';

function awardWin(state: AppState, gameId: string, reward: number, onStateChange: () => void) {
  state.coins += reward;
  state.wins[gameId] = (state.wins[gameId] || 0) + 1;
  state.mood = clampStat(state.mood + 10);
  saveState(state);
  onStateChange();
}

/* 8. Tangkap Api (Flame Dodge Arcade Canvas) */
export function renderFlameDodge(container: HTMLElement, state: AppState, onBack: () => void, onStateChange: () => void): () => void {
  const W = 380, H = 380;
  let playerX = W / 2;
  let score = 0;
  let lives = 3;
  let running = true;
  let rafId = 0;
  let tick = 0;
  const items: Array<{ x: number; y: number; vy: number; kind: 'fire' | 'coin' | 'bomb' }> = [];

  const img = new Image();
  img.src = './assets/xborg.png';

  container.innerHTML = `
    <div class="game-stage">
      <div class="game-header">
        <button class="btn" id="g-back">← Kembali</button>
        <strong class="font-display">🔥 Tangkap Api</strong>
        <button class="btn" id="g-reset">Ulang</button>
      </div>
      ${renderXborgHudHtml(state, 'Seret kiri/kanan untuk tangkap 🔥 & 🪙! Elak 💣! Target: 15 mata!')}
      <div class="game-score-bar"><span id="fd-score">Skor: 0 / 15</span><span id="fd-lives">❤️❤️❤️</span></div>
      <canvas class="board-canvas" id="fd-canvas" width="${W}" height="${H}" style="background:linear-gradient(180deg,#E6F4FF 0%,#FFF4E0 82%,#D9B382 82%);"></canvas>
    </div>
  `;

  const hud = bindXborgHud(container);
  const canvas = container.querySelector<HTMLCanvasElement>('#fd-canvas')!;
  const ctx = canvas.getContext('2d')!;
  const scoreEl = container.querySelector<HTMLElement>('#fd-score')!;
  const livesEl = container.querySelector<HTMLElement>('#fd-lives')!;

  function reset() {
    playerX = W / 2;
    score = 0;
    lives = 3;
    running = true;
    items.length = 0;
    scoreEl.textContent = 'Skor: 0 / 15';
    livesEl.textContent = '❤️❤️❤️';
    hud.react('yes', 'YES! Jom tangkap semua api!');
  }

  function loop() {
    ctx.clearRect(0, 0, W, H);
    if (running) {
      tick++;
      if (tick % 32 === 0) {
        const r = Math.random();
        items.push({
          x: 28 + Math.random() * (W - 56),
          y: -18,
          vy: 2.6 + Math.random() * 1.8,
          kind: r < 0.3 ? 'bomb' : r < 0.65 ? 'fire' : 'coin',
        });
      }
      for (let i = items.length - 1; i >= 0; i--) {
        const it = items[i];
        it.y += it.vy;
        if (Math.abs(it.x - playerX) < 34 && it.y > H - 88 && it.y < H - 18) {
          items.splice(i, 1);
          if (it.kind === 'bomb') {
            lives--;
            playSfx('lose', state.sound);
            livesEl.textContent = '❤️'.repeat(Math.max(0, lives)) || '💔';
            hud.react('aloo', 'Aloo!! Kena bom! Hati-hati!');
            if (lives <= 0) {
              running = false;
              hud.react('aloo', `Game over! Skor ${score}. Tekan Ulang untuk cuba lagi!`);
            }
          } else {
            score++;
            playSfx('move', state.sound);
            scoreEl.textContent = `Skor: ${score} / 15`;
            if (score % 5 === 0) hud.react('yes', 'YESSS! 🔥 Laju gila kau tangkap!');
            if (score >= 15) {
              running = false;
              playSfx('win', state.sound);
              awardWin(state, 'flame-dodge', 35, onStateChange);
              hud.react('yes', 'YESSS! 🏆 Kau menang Tangkap Api! +35 🪙!');
            }
          }
          continue;
        }
        if (it.y > H + 20) items.splice(i, 1);
      }
    }

    // Draw falling items
    ctx.font = '26px system-ui';
    ctx.textAlign = 'center';
    for (const it of items) {
      ctx.fillText(it.kind === 'bomb' ? '💣' : it.kind === 'fire' ? '🔥' : '🪙', it.x, it.y);
    }

    // Draw X.Borg player
    if (img.complete && img.naturalWidth > 0) {
      const h = 76;
      const w = (img.naturalWidth / img.naturalHeight) * h;
      ctx.drawImage(img, playerX - w / 2, H - h - 10, w, h);
    }
    rafId = requestAnimationFrame(loop);
  }
  rafId = requestAnimationFrame(loop);

  function movePointer(e: PointerEvent) {
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * W;
    playerX = Math.max(30, Math.min(W - 30, x));
  }
  canvas.addEventListener('pointerdown', (e) => { canvas.setPointerCapture(e.pointerId); movePointer(e); });
  canvas.addEventListener('pointermove', (e) => { if (e.buttons > 0 || e.pointerType === 'touch') movePointer(e); });

  container.querySelector('#g-reset')?.addEventListener('click', reset);
  container.querySelector('#g-back')?.addEventListener('click', () => { cancelAnimationFrame(rafId); onBack(); });
  return () => cancelAnimationFrame(rafId);
}

/* 9. 2048 Firaga */
export function render2048(container: HTMLElement, state: AppState, onBack: () => void, onStateChange: () => void): () => void {
  let board = Array<number>(16).fill(0);
  let score = 0;
  let rewarded = false;
  let sx = 0, sy = 0;

  function addTile() {
    const empty = board.map((v, i) => (v === 0 ? i : -1)).filter((i) => i >= 0);
    if (!empty.length) return;
    board[empty[Math.floor(Math.random() * empty.length)]] = Math.random() < 0.9 ? 2 : 4;
  }

  function slideLine(line: number[]): { out: number[]; gained: number } {
    const nz = line.filter((v) => v > 0);
    const out: number[] = [];
    let gained = 0;
    for (let i = 0; i < nz.length; i++) {
      if (nz[i] === nz[i + 1]) {
        const merged = nz[i] * 2;
        out.push(merged);
        gained += merged;
        i++;
      } else {
        out.push(nz[i]);
      }
    }
    while (out.length < 4) out.push(0);
    return { out, gained };
  }

  function hasMoves(): boolean {
    if (board.includes(0)) return true;
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        const v = board[r * 4 + c];
        if ((c < 3 && board[r * 4 + c + 1] === v) || (r < 3 && board[(r + 1) * 4 + c] === v)) return true;
      }
    }
    return false;
  }

  function move(dir: 'L' | 'R' | 'U' | 'D') {
    const prev = board.join(',');
    let gainedTotal = 0;
    for (let i = 0; i < 4; i++) {
      const idxs = dir === 'L' ? [i*4, i*4+1, i*4+2, i*4+3]
        : dir === 'R' ? [i*4+3, i*4+2, i*4+1, i*4]
        : dir === 'U' ? [i, i+4, i+8, i+12]
        : [i+12, i+8, i+4, i];
      const { out, gained } = slideLine(idxs.map((k) => board[k]));
      gainedTotal += gained;
      idxs.forEach((k, p) => { board[k] = out[p]; });
    }
    if (board.join(',') !== prev) {
      score += gainedTotal;
      addTile();
      playSfx(gainedTotal >= 16 ? 'flame' : 'tap', state.sound);
      if (gainedTotal >= 32) hud.react('yes', `YESSS! 🔥 Kombo +${gainedTotal}!`);
      if (!rewarded && Math.max(...board) >= 256) {
        rewarded = true;
        playSfx('win', state.sound);
        awardWin(state, 'g2048', 40, onStateChange);
        hud.react('yes', 'YESSS! 🏆 Jubin 256+ tercapai! +40 🪙!');
      } else if (!hasMoves()) {
        playSfx('lose', state.sound);
        hud.react('aloo', 'Aloo! Tiada langkah lagi! Tekan Ulang!');
      }
      draw();
    }
  }

  container.innerHTML = `
    <div class="game-stage">
      <div class="game-header">
        <button class="btn" id="g-back">← Kembali</button>
        <strong class="font-display">🔢 2048 Firaga</strong>
        <button class="btn" id="g-reset">Ulang</button>
      </div>
      ${renderXborgHudHtml(state, 'Leret atau tekan butang arah! Capai jubin 256 untuk menang +40 🪙!')}
      <div class="game-score-bar"><span id="g2-score">Skor: 0</span><span>Target: 256+</span></div>
      <div class="cozy-grid" id="g2-grid" style="grid-template-columns:repeat(4,1fr);background:#DFCBB2;padding:8px;border-radius:18px;touch-action:none;"></div>
      <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;">
        <button class="btn" data-dir="L">⬅️</button>
        <button class="btn" data-dir="U">⬆️</button>
        <button class="btn" data-dir="D">⬇️</button>
        <button class="btn" data-dir="R">➡️</button>
      </div>
    </div>
  `;
  const hud = bindXborgHud(container);
  const grid = container.querySelector<HTMLElement>('#g2-grid')!;
  const scoreEl = container.querySelector<HTMLElement>('#g2-score')!;

  const TILE_BG: Record<number, string> = {
    0: '#F4EAE0', 2: '#FFF8EC', 4: '#FFEEC7', 8: '#FFD39A', 16: '#FFAE7F',
    32: '#F98672', 64: '#F26B6B', 128: '#F6C453', 256: '#5CC5A7', 512: '#5BB8E8',
  };

  function draw() {
    scoreEl.textContent = `Skor: ${score}`;
    grid.innerHTML = board.map((v) => `
      <div class="cozy-cell" style="background:${TILE_BG[v] || '#3B2F2F'};color:${v >= 32 ? '#FFF' : '#3B2F2F'};font-size:${v >= 100 ? '18px' : '22px'};cursor:default;">
        ${v || ''}
      </div>
    `).join('');
  }

  container.querySelectorAll<HTMLButtonElement>('[data-dir]').forEach((b) => {
    b.addEventListener('click', () => move(b.dataset.dir as 'L' | 'R' | 'U' | 'D'));
  });
  grid.addEventListener('pointerdown', (e) => { sx = e.clientX; sy = e.clientY; });
  grid.addEventListener('pointerup', (e) => {
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
    if (Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? 'R' : 'L');
    else move(dy > 0 ? 'D' : 'U');
  });

  function reset() {
    board = Array(16).fill(0);
    score = 0;
    rewarded = false;
    addTile(); addTile();
    hud.react('idle', 'Papan baru! Gabung jubin sama!');
    draw();
  }

  container.querySelector('#g-reset')?.addEventListener('click', reset);
  container.querySelector('#g-back')?.addEventListener('click', onBack);
  reset();
  return () => {};
}

/* 10. Ketuk Spark (Whack-a-Spark 30s Reflex) */
export function renderWhack(container: HTMLElement, state: AppState, onBack: () => void, onStateChange: () => void): () => void {
  const holes = Array<'' | 'spark' | 'bomb'>(9).fill('');
  let score = 0;
  let timeLeft = 30;
  let active = true;

  container.innerHTML = `
    <div class="game-stage">
      <div class="game-header">
        <button class="btn" id="g-back">← Kembali</button>
        <strong class="font-display">⚡ Ketuk Spark</strong>
        <button class="btn" id="g-reset">Ulang</button>
      </div>
      ${renderXborgHudHtml(state, 'Ketuk ⚡ cepat-cepat! Jangan ketuk 💣! Capai 12 mata untuk +35 🪙!')}
      <div class="game-score-bar"><span id="wk-score">Skor: 0 / 12</span><span id="wk-time">Masa: 30s</span></div>
      <div class="cozy-grid" id="wk-grid" style="grid-template-columns:repeat(3,1fr);"></div>
    </div>
  `;
  const hud = bindXborgHud(container);
  const grid = container.querySelector<HTMLElement>('#wk-grid')!;
  const scoreEl = container.querySelector<HTMLElement>('#wk-score')!;
  const timeEl = container.querySelector<HTMLElement>('#wk-time')!;

  function draw() {
    scoreEl.textContent = `Skor: ${score} / 12`;
    timeEl.textContent = `Masa: ${timeLeft}s`;
    grid.innerHTML = holes.map((h, i) => `
      <button class="cozy-cell" data-i="${i}" style="background:${h === 'spark' ? '#FFF0C2' : h === 'bomb' ? '#FDE4E7' : '#F6ECE0'};">
        ${h === 'spark' ? '⚡' : h === 'bomb' ? '💣' : '🕳️'}
      </button>
    `).join('');
  }

  const spawnIv = window.setInterval(() => {
    if (!active) return;
    holes.fill('');
    const idx = Math.floor(Math.random() * 9);
    holes[idx] = Math.random() < 0.24 ? 'bomb' : 'spark';
    draw();
  }, 720);

  const timeIv = window.setInterval(() => {
    if (!active) return;
    timeLeft--;
    if (timeLeft <= 0) {
      active = false;
      holes.fill('');
      if (score >= 12) {
        playSfx('win', state.sound);
        awardWin(state, 'whack', 35, onStateChange);
        hud.react('yes', `YESSS! 🏆 Refleks kilat (${score} mata)! +35 🪙!`);
      } else {
        playSfx('lose', state.sound);
        hud.react('aloo', `Aloo! Masa tamat (${score}/12). Cuba lagi!`);
      }
    }
    draw();
  }, 1000);

  grid.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-i]');
    if (!btn || !active) return;
    const i = Number(btn.dataset.i);
    if (holes[i] === 'spark') {
      score++;
      holes[i] = '';
      playSfx('tap', state.sound);
      if (score % 4 === 0) hud.react('yes', 'YES! Pantas gila!');
      draw();
    } else if (holes[i] === 'bomb') {
      score = Math.max(0, score - 2);
      holes[i] = '';
      playSfx('lose', state.sound);
      hud.react('aloo', 'Aloo! Terketuk bom (-2)!');
      draw();
    }
  });

  container.querySelector('#g-reset')?.addEventListener('click', () => {
    score = 0; timeLeft = 30; active = true; holes.fill('');
    hud.react('yes', 'Mula! Ketuk semua spark!');
    draw();
  });
  container.querySelector('#g-back')?.addEventListener('click', () => {
    clearInterval(spawnIv); clearInterval(timeIv); onBack();
  });

  draw();
  return () => { clearInterval(spawnIv); clearInterval(timeIv); };
}
