import { type AppState, consumePower, saveState, unlockItem } from '../core/state.ts';
import { GAMES, type GameDef } from '../core/catalog.ts';
import { pxIcon } from '../core/pixelIcons.ts';
import { playSfx } from '../core/sfx.ts';
import { renderDamUlar } from './damUlar.ts';
import { renderCarrom } from './carrom.ts';
import { renderCongkak } from './congkak.ts';
import { renderChess } from './chess.ts';
import { renderConnect4, renderMemory, renderRPS, renderTTT } from './boardGames.ts';
import { render2048, renderFlameDodge } from './arcadeGames.ts';

type ActiveView = 'hub' | GameDef['id'];

const GAME_NUM: Record<GameDef['id'], string> = {
  'dam-ular': '01',
  ttt: '02',
  congkak: '03',
  carrom: '04',
  chess: '05',
  connect4: '06',
  memory: '07',
  rps: '08',
  'flame-dodge': '09',
  g2048: '10',
};

export function renderGames(
  container: HTMLElement,
  state: AppState,
  toast: (msg: string) => void,
  onStateChange: () => void
): () => void {
  let activeGame: ActiveView = 'hub';
  let cleanupGame: () => void = () => {};

  function show(id: ActiveView) {
    cleanupGame();
    activeGame = id;
    const back = () => show('hub');

    if (id !== 'hub') {
      if (state.powerUnit <= 0) {
        toast('Tiada elektrik! Pergi KERJA & bayar BIL dulu untuk main konsol!');
        playSfx('lose', state.sound);
        show('hub');
        return;
      }
      consumePower(state, 4);
      saveState(state);
      onStateChange();
    }

    if (id === 'dam-ular') { cleanupGame = renderDamUlar(container, state, back, onStateChange); return; }
    if (id === 'carrom') { cleanupGame = renderCarrom(container, state, back, onStateChange); return; }
    if (id === 'congkak') { cleanupGame = renderCongkak(container, state, back, onStateChange); return; }
    if (id === 'chess') { cleanupGame = renderChess(container, state, back, onStateChange); return; }
    if (id === 'ttt') { cleanupGame = renderTTT(container, state, back, onStateChange); return; }
    if (id === 'connect4') { cleanupGame = renderConnect4(container, state, back, onStateChange); return; }
    if (id === 'memory') { cleanupGame = renderMemory(container, state, back, onStateChange); return; }
    if (id === 'rps') { cleanupGame = renderRPS(container, state, back, onStateChange); return; }
    if (id === 'flame-dodge') { cleanupGame = renderFlameDodge(container, state, back, onStateChange); return; }
    if (id === 'g2048') { cleanupGame = render2048(container, state, back, onStateChange); return; }

    container.innerHTML = `
      <div class="page-pad">
        <div>
          <h2 class="section-title">10 GAME PIXEL VS X.BORG</h2>
          <p class="section-sub">${state.powerUnit <= 0 ? 'ELEKTRIK PUTUS! Bayar bil di tab BILIK > BIL dulu!' : 'Pilih kartrij game & lawan CPU X.Borg!'}</p>
        </div>
        <div class="games-grid">
          ${GAMES.map((g) => {
            const unlocked = state.unlockedGames.includes(g.id);
            const wins = state.wins[g.id] || 0;
            return `
              <button class="game-card ${unlocked ? '' : 'locked'}" data-game="${g.id}">
                <div class="game-ico">${unlocked ? GAME_NUM[g.id] : pxIcon('lock', 18)}</div>
                <div class="game-name">${g.name}</div>
                <div class="game-desc">${g.desc}</div>
                <div class="price-tag ${unlocked ? 'free' : ''}">
                  ${unlocked ? `${pxIcon('trophy', 12)} ${wins} • +${g.reward}` : `${pxIcon('coin', 12)} ${g.price}`}
                </div>
              </button>
            `;
          }).join('')}
        </div>
      </div>
    `;

    container.querySelectorAll<HTMLButtonElement>('[data-game]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const g = GAMES.find((x) => x.id === btn.dataset.game)!;
        if (state.unlockedGames.includes(g.id)) {
          playSfx('tap', state.sound);
          show(g.id);
        } else if (unlockItem(state, 'game', g.id, g.price)) {
          playSfx('win', state.sound);
          saveState(state);
          onStateChange();
          toast(`YES! Game ${g.name} dibuka!`);
          show(g.id);
        } else {
          playSfx('lose', state.sound);
          toast(`Perlu ${g.price} syiling untuk buka ${g.name}!`);
        }
      });
    });
    cleanupGame = () => {};
  }

  show(activeGame);
  return () => cleanupGame();
}
