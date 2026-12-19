import { type AppState, clampStat, saveState } from '../core/state.ts';
import { playSfx } from '../core/sfx.ts';
import { bindXborgHud, renderXborgHudHtml } from './xborgHud.ts';

// Traditional Malay Congkak (Mancala): 7 pits per side + 2 Rumah (Induk)
// Indices: 0..6 = Player pits (left to right), 7 = Player Rumah (right)
//          8..14 = CPU pits (right to left), 15 = CPU Rumah (left)
export function renderCongkak(
  container: HTMLElement,
  state: AppState,
  onBack: () => void,
  onStateChange: () => void
): () => void {
  const pits = Array<number>(16).fill(5);
  pits[7] = 0;
  pits[15] = 0;
  let turn: 'player' | 'bot' = 'player';
  let over = false;
  let timer = 0;

  container.innerHTML = `
    <div class="game-stage">
      <div class="game-header">
        <button class="btn" id="g-back">KELUAR</button>
        <div class="game-title-banner">CONGKAK • CPU VS PLAYER</div>
        <button class="btn" id="g-reset">ULANG</button>
      </div>
      ${renderXborgHudHtml(state, 'Giliran kau! Pilih lubang bawah untuk sebar biji!')}
      <div class="game-score-bar">
        <span id="ck-score">RUMAH KAU: 0 | X.BORG: 0</span>
        <span id="ck-turn">GILIRAN: KAU</span>
      </div>
      <div id="ck-board" style="background:#7A4B28;border:3px solid #232931;padding:10px;border-radius:26px;box-shadow:inset 2px 2px 0 #A86F43;">
        <div style="display:grid;grid-template-columns:46px 1fr 46px;gap:6px;align-items:center;">
          <div id="ck-cpu-home" style="height:108px;border-radius:20px;background:#4A2C16;border:2px solid #232931;color:#F6C453;display:grid;place-items:center;font-family:Silkscreen,monospace;font-size:15px;">0</div>
          <div style="display:flex;flex-direction:column;gap:8px;">
            <div id="ck-cpu-row" style="display:grid;grid-template-columns:repeat(7,1fr);gap:4px;border:2px solid #E03C4B;padding:4px;border-radius:10px;"></div>
            <div id="ck-plr-row" style="display:grid;grid-template-columns:repeat(7,1fr);gap:4px;border:2px solid #38B6FF;padding:4px;border-radius:10px;"></div>
          </div>
          <div id="ck-plr-home" style="height:108px;border-radius:20px;background:#4A2C16;border:2px solid #232931;color:#38B6FF;display:grid;place-items:center;font-family:Silkscreen,monospace;font-size:15px;">0</div>
        </div>
      </div>
    </div>
  `;

  const hud = bindXborgHud(container);
  const cpuRow = container.querySelector<HTMLElement>('#ck-cpu-row')!;
  const plrRow = container.querySelector<HTMLElement>('#ck-plr-row')!;
  const cpuHome = container.querySelector<HTMLElement>('#ck-cpu-home')!;
  const plrHome = container.querySelector<HTMLElement>('#ck-plr-home')!;
  const scoreEl = container.querySelector<HTMLElement>('#ck-score')!;
  const turnEl = container.querySelector<HTMLElement>('#ck-turn')!;

  function checkEnd(): boolean {
    const pEmpty = pits.slice(0, 7).every((v) => v === 0);
    const bEmpty = pits.slice(8, 15).every((v) => v === 0);
    if (!pEmpty && !bEmpty) return false;
    for (let i = 0; i < 7; i++) { pits[7] += pits[i]; pits[i] = 0; }
    for (let i = 8; i < 15; i++) { pits[15] += pits[i]; pits[i] = 0; }
    over = true;
    draw();
    if (pits[7] >= pits[15]) {
      state.coins += 30;
      state.wins.congkak = (state.wins.congkak || 0) + 1;
      state.mood = clampStat(state.mood + 10);
      playSfx('win', state.sound);
      hud.react('aloo', `Aloo! Kau menang Congkak (${pits[7]}-${pits[15]})! +30 syiling!`);
    } else {
      playSfx('lose', state.sound);
      hud.react('yes', `YESSS! Lubang aku lagi banyak biji (${pits[15]}-${pits[7]})!`);
    }
    saveState(state);
    onStateChange();
    return true;
  }

  function sow(startIdx: number, who: 'player' | 'bot'): boolean {
    let seeds = pits[startIdx];
    if (seeds <= 0) return false;
    pits[startIdx] = 0;
    let idx = startIdx;
    const skip = who === 'player' ? 15 : 7;
    const home = who === 'player' ? 7 : 15;

    while (seeds > 0) {
      idx = (idx + 1) % 16;
      if (idx === skip) continue;
      pits[idx]++;
      seeds--;
    }

    // Capture opposite pit if landing in empty own pit
    if (who === 'player' && idx >= 0 && idx <= 6 && pits[idx] === 1) {
      const opp = 14 - idx;
      if (pits[opp] > 0) {
        pits[7] += pits[opp] + 1;
        pits[opp] = 0;
        pits[idx] = 0;
        hud.react('aloo', 'Aloo! Kau tembak habis biji lubang aku!');
      }
    } else if (who === 'bot' && idx >= 8 && idx <= 14 && pits[idx] === 1) {
      const opp = 14 - idx;
      if (pits[opp] > 0) {
        pits[15] += pits[opp] + 1;
        pits[opp] = 0;
        pits[idx] = 0;
        hud.react('yes', 'YES! Haha aku tembak biji kau!');
      }
    }

    playSfx('clack', state.sound);
    return idx === home; // Free extra turn if landing in own Rumah!
  }

  function draw() {
    cpuHome.textContent = String(pits[15]);
    plrHome.textContent = String(pits[7]);
    scoreEl.textContent = `RUMAH KAU: ${pits[7]} | X.BORG: ${pits[15]}`;
    turnEl.textContent = over ? 'TAMAT' : turn === 'player' ? 'GILIRAN: KAU' : 'GILIRAN: X.BORG';

    // CPU row displays indices 14 down to 8 (left to right)
    cpuRow.innerHTML = [14, 13, 12, 11, 10, 9, 8]
      .map((i) => `<div style="aspect-ratio:1/1;border-radius:50%;background:#4A2C16;border:2px solid #232931;color:#FFFDF7;display:grid;place-items:center;font-family:Silkscreen,monospace;font-size:11px;">${pits[i]}</div>`)
      .join('');

    // Player row displays indices 0 to 6 (clickable)
    plrRow.innerHTML = [0, 1, 2, 3, 4, 5, 6]
      .map((i) => `<button data-pit="${i}" style="aspect-ratio:1/1;border-radius:50%;background:${pits[i] > 0 && turn === 'player' ? '#5C381D' : '#3B2210'};border:2px solid #232931;color:#38B6FF;display:grid;place-items:center;font-family:Silkscreen,monospace;font-size:11px;cursor:pointer;padding:0;min-height:36px;">${pits[i]}</button>`)
      .join('');
  }

  function botStep() {
    if (over) return;
    const valid = [8, 9, 10, 11, 12, 13, 14].filter((i) => pits[i] > 0);
    if (!valid.length) { checkEnd(); return; }
    // Prefer landing in own Rumah (15)
    const exact = valid.find((i) => i + pits[i] === 15);
    const pick = exact ?? valid[Math.floor(Math.random() * valid.length)];
    const extra = sow(pick, 'bot');
    draw();
    if (checkEnd()) return;
    if (extra) {
      hud.react('yes', 'YES! Masuk Rumah! Giliran aku lagi!');
      timer = window.setTimeout(botStep, 600);
    } else {
      turn = 'player';
      hud.react('idle', 'Giliran kau ambil biji!');
      draw();
    }
  }

  plrRow.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-pit]');
    if (!btn || over || turn !== 'player') return;
    const i = Number(btn.dataset.pit);
    if (pits[i] <= 0) return;
    const extra = sow(i, 'player');
    draw();
    if (checkEnd()) return;
    if (extra) {
      hud.react('aloo', 'Eh masuk Rumah! Kau dapat giliran lagi!');
    } else {
      turn = 'bot';
      draw();
      hud.react('idle', 'Giliran aku sebar biji...');
      timer = window.setTimeout(botStep, 600);
    }
  });

  container.querySelector('#g-reset')?.addEventListener('click', () => {
    clearTimeout(timer);
    pits.fill(5); pits[7] = 0; pits[15] = 0;
    turn = 'player'; over = false;
    hud.react('yes', 'Papan Congkak baru! Jom mula!');
    draw();
  });
  container.querySelector('#g-back')?.addEventListener('click', () => { clearTimeout(timer); onBack(); });

  draw();
  return () => clearTimeout(timer);
}
