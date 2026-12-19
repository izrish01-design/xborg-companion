import { type AppState, saveState, unlockItem } from './core/state.ts';
import { GAMES, SKINS } from './core/catalog.ts';
import { pxIcon } from './core/pixelIcons.ts';
import { playSfx } from './core/sfx.ts';

type ShopTab = 'kostum' | 'street' | 'collab' | 'games';

export function renderShop(
  container: HTMLElement,
  state: AppState,
  toast: (msg: string) => void,
  onStateChange: () => void
): () => void {
  let activeTab: ShopTab = 'kostum';

  function draw() {
    container.innerHTML = `
      <div class="page-pad">
        <div>
          <h2 class="section-title">KEDAI SKIN & GAME</h2>
          <p class="section-sub">40 Skin Pixel X.Borg sebenar + Game untuk dibuka!</p>
        </div>

        <div class="shop-tabs">
          <button class="btn ${activeTab === 'kostum' ? 'btn-primary' : ''}" data-stab="kostum" style="font-size:9px;padding:6px 4px;">KOSTUM</button>
          <button class="btn ${activeTab === 'street' ? 'btn-sky' : ''}" data-stab="street" style="font-size:9px;padding:6px 4px;">STREET</button>
          <button class="btn ${activeTab === 'collab' ? 'btn-gold' : ''}" data-stab="collab" style="font-size:9px;padding:6px 4px;">COLLAB</button>
          <button class="btn ${activeTab === 'games' ? 'btn-mint' : ''}" data-stab="games" style="font-size:9px;padding:6px 4px;">GAME</button>
        </div>

        <div id="shop-body"></div>
      </div>
    `;

    container.querySelectorAll<HTMLButtonElement>('[data-stab]').forEach((b) => {
      b.addEventListener('click', () => {
        activeTab = b.dataset.stab as ShopTab;
        playSfx('tap', state.sound);
        draw();
      });
    });

    const body = container.querySelector<HTMLElement>('#shop-body')!;

    if (activeTab !== 'games') {
      const items = SKINS.filter((s) => s.category === activeTab);
      body.innerHTML = `<div class="shop-grid">
        ${items.map((s) => {
          const owned = state.unlockedSkins.includes(s.id);
          const equipped = state.equippedSkin === s.id;
          return `
            <div class="skin-card">
              <div class="skin-preview"><img src="${s.sprite}" alt="${s.name}" /></div>
              <div class="game-name">${s.name}</div>
              <button class="btn ${equipped ? 'btn-mint' : owned ? 'btn-sky' : 'btn-gold'}" data-buy-skin="${s.id}" style="width:100%;min-height:38px;font-size:9.5px;">
                ${equipped ? 'DIPAKAI' : owned ? 'PAKAI' : `${pxIcon('coin', 13)} ${s.price}`}
              </button>
            </div>
          `;
        }).join('')}
      </div>`;

      body.querySelectorAll<HTMLButtonElement>('[data-buy-skin]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const skin = SKINS.find((x) => x.id === btn.dataset.buySkin)!;
          if (state.unlockedSkins.includes(skin.id)) {
            state.equippedSkin = skin.id;
            playSfx('move', state.sound);
            toast(`Skin ${skin.name} dipakai!`);
          } else if (unlockItem(state, 'skin', skin.id, skin.price)) {
            playSfx('win', state.sound);
            toast(`YES! Skin ${skin.name} dibuka!`);
          } else {
            playSfx('lose', state.sound);
            toast(`Syiling tak cukup! Perlukan ${skin.price}.`);
            return;
          }
          saveState(state);
          onStateChange();
          draw();
        });
      });
    } else {
      const paidGames = GAMES.filter((g) => g.price > 0);
      body.innerHTML = `<div class="games-grid">
        ${paidGames.map((g) => {
          const owned = state.unlockedGames.includes(g.id);
          return `
            <div class="skin-card">
              <div class="game-ico">${pxIcon(owned ? 'game' : 'lock', 18)}</div>
              <div class="game-name">${g.name}</div>
              <div class="game-desc">${g.desc}</div>
              <button class="btn ${owned ? 'btn-mint' : 'btn-gold'}" data-buy-game="${g.id}" ${owned ? 'disabled' : ''} style="width:100%;min-height:38px;font-size:9.5px;">
                ${owned ? 'DIBUKA' : `${pxIcon('coin', 13)} ${g.price}`}
              </button>
            </div>
          `;
        }).join('')}
      </div>`;

      body.querySelectorAll<HTMLButtonElement>('[data-buy-game]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const g = GAMES.find((x) => x.id === btn.dataset.buyGame)!;
          if (unlockItem(state, 'game', g.id, g.price)) {
            playSfx('win', state.sound);
            toast(`YES! Game ${g.name} dibuka!`);
            saveState(state);
            onStateChange();
            draw();
          } else {
            playSfx('lose', state.sound);
            toast(`Syiling tak cukup! Perlukan ${g.price}.`);
          }
        });
      });
    }
  }

  draw();
  return () => {};
}
