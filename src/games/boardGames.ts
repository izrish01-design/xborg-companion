import { type AppState, clampStat, saveState } from '../core/state.ts';
import { playSfx } from '../core/sfx.ts';
import { bindXborgHud, renderXborgHudHtml } from './xborgHud.ts';

function awardWin(state: AppState, gameId: string, reward: number, onStateChange: () => void) {
  state.coins += reward;
  state.wins[gameId] = (state.wins[gameId] || 0) + 1;
  state.mood = clampStat(state.mood + 8);
  saveState(state);
  onStateChange();
}

/* 4. Tic-Tac-Toe (Pangkah Bulat) */
export function renderTTT(container: HTMLElement, state: AppState, onBack: () => void, onStateChange: () => void): () => void {
  const board = Array<string>(9).fill('');
  let over = false;
  let botThinking = false;
  let timer = 0;

  container.innerHTML = `
    <div class="game-stage">
      <div class="game-header">
        <button class="btn" id="g-back">← Kembali</button>
        <strong class="font-display">⭕ Pangkah Bulat</strong>
        <button class="btn" id="g-reset">Ulang</button>
      </div>
      ${renderXborgHudHtml(state, 'Kau main ⭕, aku main ❌! Jom tengok siapa cepat!')}
      <div class="cozy-grid" id="ttt-grid" style="grid-template-columns:repeat(3,1fr);"></div>
    </div>
  `;
  const hud = bindXborgHud(container);
  const grid = container.querySelector<HTMLElement>('#ttt-grid')!;
  const LINES = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];

  const winner = () => {
    for (const [a,b,c] of LINES) if (board[a] && board[a] === board[b] && board[a] === board[c]) return board[a];
    return board.every(Boolean) ? 'draw' : '';
  };

  function draw() {
    grid.innerHTML = board.map((v, i) => `
      <button class="cozy-cell" data-i="${i}" style="border-color:#38B6FF;box-shadow:inset 0 0 8px rgba(56,182,255,0.35);color:${v === 'X' ? '#E03C4B' : '#38B6FF'};font-size:36px;">
        ${v}
      </button>
    `).join('');
  }

  function botMove() {
    botThinking = false;
    const empty = board.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0);
    if (!empty.length) return;
    // Try win or block, else center/random
    let pick = -1;
    for (const sym of ['X', 'O']) {
      for (const i of empty) {
        board[i] = sym;
        if (winner() === sym) { pick = i; board[i] = ''; break; }
        board[i] = '';
      }
      if (pick >= 0) break;
    }
    if (pick < 0) pick = empty.includes(4) ? 4 : empty[Math.floor(Math.random() * empty.length)];
    board[pick] = 'X';
    playSfx('move', state.sound);
    draw();
    const w = winner();
    if (w === 'X') {
      over = true;
      playSfx('lose', state.sound);
      hud.react('yes', 'YESSS! 🔥 Aku menang Pangkah Bulat!');
    } else if (w === 'draw') {
      over = true;
      hud.react('idle', 'Seri lah! Sama kuat!');
    } else {
      hud.react('idle', 'Giliran kau pula!');
    }
  }

  grid.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-i]');
    if (!btn || over || botThinking) return;
    const i = Number(btn.dataset.i);
    if (board[i]) return;
    board[i] = 'O';
    playSfx('tap', state.sound);
    draw();
    const w = winner();
    if (w === 'O') {
      over = true;
      playSfx('win', state.sound);
      awardWin(state, 'ttt', 15, onStateChange);
      hud.react('aloo', 'Aloo! Kau menang! Nah +15 🪙!');
    } else if (w === 'draw') {
      over = true;
      hud.react('idle', 'Seri! Cuba lagi!');
    } else {
      botThinking = true;
      timer = window.setTimeout(botMove, 360);
    }
  });

  container.querySelector('#g-reset')?.addEventListener('click', () => {
    clearTimeout(timer);
    board.fill('');
    over = false;
    botThinking = false;
    hud.react('yes', 'Pusingan baru! Aku tak bagi chance!');
    draw();
  });
  container.querySelector('#g-back')?.addEventListener('click', () => { clearTimeout(timer); onBack(); });
  draw();
  return () => clearTimeout(timer);
}

/* 5. Connect 4 (Empat Sekata) */
export function renderConnect4(container: HTMLElement, state: AppState, onBack: () => void, onStateChange: () => void): () => void {
  const ROWS = 6, COLS = 7;
  const gridData = Array.from({ length: ROWS }, () => Array<number>(COLS).fill(0));
  let over = false;
  let botThinking = false;
  let timer = 0;

  container.innerHTML = `
    <div class="game-stage">
      <div class="game-header">
        <button class="btn" id="g-back">← Kembali</button>
        <strong class="font-display">🔴 Empat Sekata</strong>
        <button class="btn" id="g-reset">Ulang</button>
      </div>
      ${renderXborgHudHtml(state, 'Tap mana-mana lajur untuk jatuhkan cakera biru kau!')}
      <div class="cozy-grid" id="c4-grid" style="grid-template-columns:repeat(7,1fr);gap:5px;background:#D9B382;padding:8px;border-radius:18px;border:3px solid #B58958;"></div>
    </div>
  `;
  const hud = bindXborgHud(container);
  const gridEl = container.querySelector<HTMLElement>('#c4-grid')!;

  function drop(col: number, p: number): boolean {
    for (let r = ROWS - 1; r >= 0; r--) {
      if (gridData[r][col] === 0) { gridData[r][col] = p; return true; }
    }
    return false;
  }

  function hasWon(p: number): boolean {
    const dirs = [[0,1],[1,0],[1,1],[1,-1]];
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (gridData[r][c] !== p) continue;
        for (const [dr, dc] of dirs) {
          let cnt = 0;
          for (let k = 0; k < 4; k++) {
            const nr = r + dr * k, nc = c + dc * k;
            if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS && gridData[nr][nc] === p) cnt++;
          }
          if (cnt === 4) return true;
        }
      }
    }
    return false;
  }

  function draw() {
    let html = '';
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const v = gridData[r][c];
        const bg = v === 1 ? '#5BB8E8' : v === 2 ? '#F26B6B' : '#FFF9F0';
        html += `<button class="cozy-cell" data-c="${c}" style="border-radius:50%;background:${bg};box-shadow:inset 0 2px 4px rgba(0,0,0,0.12);min-height:40px;"></button>`;
      }
    }
    gridEl.innerHTML = html;
  }

  function botTurn() {
    botThinking = false;
    const valid = Array.from({ length: COLS }, (_, c) => c).filter((c) => gridData[0][c] === 0);
    if (!valid.length) { over = true; hud.react('idle', 'Papan penuh! Seri!'); return; }
    let pick = -1;
    for (const p of [2, 1]) {
      for (const c of valid) {
        let r = ROWS - 1; while (r >= 0 && gridData[r][c] !== 0) r--;
        gridData[r][c] = p;
        const win = hasWon(p);
        gridData[r][c] = 0;
        if (win) { pick = c; break; }
      }
      if (pick >= 0) break;
    }
    if (pick < 0) pick = valid[Math.floor(Math.random() * valid.length)];
    drop(pick, 2);
    playSfx('clack', state.sound);
    draw();
    if (hasWon(2)) {
      over = true;
      playSfx('lose', state.sound);
      hud.react('yes', 'YESSS! 🔥 4 sebaris! Aku menang!');
    } else if (gridData[0].every((v) => v !== 0)) {
      over = true;
      hud.react('idle', 'Papan penuh! Seri!');
    } else {
      hud.react('idle', 'Giliran kau jatuhkan cakera!');
    }
  }

  gridEl.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-c]');
    if (!btn || over || botThinking) return;
    const c = Number(btn.dataset.c);
    if (!drop(c, 1)) return;
    playSfx('clack', state.sound);
    draw();
    if (hasWon(1)) {
      over = true;
      playSfx('win', state.sound);
      awardWin(state, 'connect4', 30, onStateChange);
      hud.react('aloo', 'Aloo! Empat sekata! Kau menang +30 🪙!');
    } else if (gridData[0].every((v) => v !== 0)) {
      over = true;
      hud.react('idle', 'Papan penuh! Seri!');
    } else {
      botThinking = true;
      hud.react('idle', 'Hmm... kejap aku blok!');
      timer = window.setTimeout(botTurn, 380);
    }
  });

  container.querySelector('#g-reset')?.addEventListener('click', () => {
    clearTimeout(timer);
    gridData.forEach((row) => row.fill(0));
    over = false;
    botThinking = false;
    hud.react('yes', 'Papan kosong balik! Jom mula!');
    draw();
  });
  container.querySelector('#g-back')?.addEventListener('click', () => { clearTimeout(timer); onBack(); });
  draw();
  return () => clearTimeout(timer);
}

/* 6. Memory Match (Padan Kad X.Borg) */
export function renderMemory(container: HTMLElement, state: AppState, onBack: () => void, onStateChange: () => void): () => void {
  const ICONS = ['🔥', '⚡', '🍔', '👑', '🎮', '❄️', '🚀', '⭐'];
  let deck: Array<{ ico: string; open: boolean; done: boolean }> = [];
  let first = -1;
  let lock = false;
  let moves = 0;
  let timer = 0;

  function setup() {
    const pairs = [...ICONS, ...ICONS].sort(() => Math.random() - 0.5);
    deck = pairs.map((ico) => ({ ico, open: false, done: false }));
    first = -1;
    lock = false;
    moves = 0;
  }

  container.innerHTML = `
    <div class="game-stage">
      <div class="game-header">
        <button class="btn" id="g-back">← Kembali</button>
        <strong class="font-display">🃏 Padan Kad</strong>
        <button class="btn" id="g-reset">Ulang</button>
      </div>
      ${renderXborgHudHtml(state, 'Cari semua 8 pasangan kad! Uji memori kau!')}
      <div class="game-score-bar"><span id="mem-moves">Langkah: 0</span><span>Ganjaran: +25 🪙</span></div>
      <div class="cozy-grid" id="mem-grid" style="grid-template-columns:repeat(4,1fr);"></div>
    </div>
  `;
  const hud = bindXborgHud(container);
  const grid = container.querySelector<HTMLElement>('#mem-grid')!;
  const movesEl = container.querySelector<HTMLElement>('#mem-moves')!;

  function draw() {
    movesEl.textContent = `Langkah: ${moves}`;
    grid.innerHTML = deck.map((c, i) => `
      <button class="cozy-cell" data-i="${i}" style="background:${c.done ? '#DFF5EA' : c.open ? '#FFF4D4' : '#FFFFFF'};">
        ${c.open || c.done ? c.ico : '❓'}
      </button>
    `).join('');
  }

  grid.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-i]');
    if (!btn || lock) return;
    const i = Number(btn.dataset.i);
    if (deck[i].open || deck[i].done) return;
    deck[i].open = true;
    playSfx('tap', state.sound);
    draw();

    if (first < 0) {
      first = i;
      return;
    }
    moves++;
    if (deck[first].ico === deck[i].ico) {
      deck[first].done = true;
      deck[i].done = true;
      first = -1;
      playSfx('move', state.sound);
      hud.react('yes', 'YES! Tepat sekali pasangan tu!');
      draw();
      if (deck.every((c) => c.done)) {
        playSfx('win', state.sound);
        awardWin(state, 'memory', 25, onStateChange);
        hud.react('yes', `YESSS! Siap dalam ${moves} langkah! +25 🪙!`);
      }
    } else {
      lock = true;
      const a = first;
      first = -1;
      hud.react('aloo', 'Aloo! Tak sama, cuba ingat posisi tu!');
      timer = window.setTimeout(() => {
        deck[a].open = false;
        deck[i].open = false;
        lock = false;
        draw();
      }, 650);
    }
  });

  container.querySelector('#g-reset')?.addEventListener('click', () => { clearTimeout(timer); setup(); hud.react('idle', 'Kad digaul semula!'); draw(); });
  container.querySelector('#g-back')?.addEventListener('click', () => { clearTimeout(timer); onBack(); });
  setup();
  draw();
  return () => clearTimeout(timer);
}

/* 7. Batu Gunting Kertas (RPS Battle Best-of-5) */
export function renderRPS(container: HTMLElement, state: AppState, onBack: () => void, onStateChange: () => void): () => void {
  let pScore = 0, bScore = 0, over = false;
  const CHOICES = [
    { id: 'batu', ico: '✊', label: 'Batu' },
    { id: 'gunting', ico: '✌️', label: 'Gunting' },
    { id: 'kertas', ico: '✋', label: 'Kertas' },
  ];

  container.innerHTML = `
    <div class="game-stage">
      <div class="game-header">
        <button class="btn" id="g-back">← Kembali</button>
        <strong class="font-display">✊ Batu Gunting Kertas</strong>
        <button class="btn" id="g-reset">Ulang</button>
      </div>
      ${renderXborgHudHtml(state, 'First to 3 mata menang! Pilih senjata kau!')}
      <div class="game-score-bar"><span id="rps-score">Kau: 0 — X.Borg: 0</span><span>Target: 3 Mata</span></div>
      <div id="rps-arena" style="display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:12px;background:#FFFFFF;border:2px solid var(--border);border-radius:22px;padding:24px 14px;text-align:center;">
        <div><div style="font-size:12px;font-weight:800;color:var(--ink-muted);">KAU</div><div id="rps-p" style="font-size:52px;">❔</div></div>
        <strong class="font-display" style="font-size:22px;color:var(--coral);">VS</strong>
        <div><div style="font-size:12px;font-weight:800;color:var(--ink-muted);">X.BORG</div><div id="rps-b" style="font-size:52px;">❔</div></div>
      </div>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;">
        ${CHOICES.map((c) => `<button class="btn btn-butter" data-pick="${c.id}" style="flex-direction:column;min-height:74px;"><span style="font-size:26px;">${c.ico}</span><span>${c.label}</span></button>`).join('')}
      </div>
    </div>
  `;
  const hud = bindXborgHud(container);
  const scoreEl = container.querySelector<HTMLElement>('#rps-score')!;
  const pEl = container.querySelector<HTMLElement>('#rps-p')!;
  const bEl = container.querySelector<HTMLElement>('#rps-b')!;

  container.querySelectorAll<HTMLButtonElement>('[data-pick]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (over) return;
      const p = CHOICES.find((c) => c.id === btn.dataset.pick)!;
      const b = CHOICES[Math.floor(Math.random() * 3)];
      pEl.textContent = p.ico;
      bEl.textContent = b.ico;
      playSfx('tap', state.sound);

      if (p.id === b.id) {
        hud.react('idle', 'Sama pulak! Cuba lagi!');
      } else if (
        (p.id === 'batu' && b.id === 'gunting') ||
        (p.id === 'gunting' && b.id === 'kertas') ||
        (p.id === 'kertas' && b.id === 'batu')
      ) {
        pScore++;
        hud.react('aloo', 'Aloo! Kena makan pulak aku!');
      } else {
        bScore++;
        hud.react('yes', 'YESSS! 🔥 Aku baca fikiran kau!');
      }

      scoreEl.textContent = `Kau: ${pScore} — X.Borg: ${bScore}`;
      if (pScore >= 3) {
        over = true;
        playSfx('win', state.sound);
        awardWin(state, 'rps', 25, onStateChange);
        hud.react('aloo', 'Aloo! Kau menang 3 mata! Nah +25 🪙!');
      } else if (bScore >= 3) {
        over = true;
        playSfx('lose', state.sound);
        hud.react('yes', 'YESSS! 🔥 Aku juara Batu Gunting Kertas!');
      }
    });
  });

  container.querySelector('#g-reset')?.addEventListener('click', () => {
    pScore = 0; bScore = 0; over = false;
    pEl.textContent = '❔'; bEl.textContent = '❔';
    scoreEl.textContent = 'Kau: 0 — X.Borg: 0';
    hud.react('yes', 'Jom lawan pusingan baru!');
  });
  container.querySelector('#g-back')?.addEventListener('click', onBack);
  return () => {};
}
