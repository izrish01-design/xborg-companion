import './styles.css';
import { applyDecay, loadState, saveState } from './core/state.ts';
import { pxIcon } from './core/pixelIcons.ts';
import { renderRoom } from './room.ts';
import { renderChat } from './chat.ts';
import { renderGames } from './games/hub.ts';
import { renderShop } from './shop.ts';
import { renderSettings } from './settings.ts';

type Tab = 'room' | 'chat' | 'games' | 'shop' | 'settings';

const state = loadState();
let cleanupScreen: () => void = () => {};

function renderHearts(mood: number): string {
  const filled = Math.max(1, Math.min(5, Math.round(mood / 20)));
  let html = '';
  for (let i = 0; i < 5; i++) html += pxIcon(i < filled ? 'heart' : 'heartEmpty', 14);
  return html;
}

const app = document.querySelector<HTMLElement>('#app')!;
app.innerHTML = `
  <header class="topbar">
    <div class="hud-left">
      <span class="tam-led ${state.powerUnit <= 0 ? 'off' : ''}" id="power-led" aria-hidden="true"></span>
      <div>
        <div class="brand-title">X.BORG POCKET</div>
        <div class="heart-row" id="heart-row">${renderHearts(state.mood)}</div>
      </div>
    </div>
    <div class="coin-pill" id="coin-pill">${pxIcon('coin', 16)} <span>${state.coins}</span></div>
  </header>
  <main class="screen" id="screen"></main>
  <div class="bottom-nav-wrap">
    <nav class="bottom-nav" aria-label="Navigasi utama">
      <button class="nav-btn active" data-tab="room">${pxIcon('home', 20)}<span>BILIK</span></button>
      <button class="nav-btn" data-tab="chat">${pxIcon('chat', 20)}<span>CHAT</span></button>
      <button class="nav-btn" data-tab="games">${pxIcon('game', 20)}<span>GAME</span></button>
      <button class="nav-btn" data-tab="shop">${pxIcon('shop', 20)}<span>KEDAI</span></button>
      <button class="nav-btn" data-tab="settings">${pxIcon('gear', 20)}<span>SET</span></button>
    </nav>
  </div>
  <div class="toast" id="toast"></div>
`;

const screen = app.querySelector<HTMLElement>('#screen')!;
const coinPill = app.querySelector<HTMLElement>('#coin-pill')!;
const heartRow = app.querySelector<HTMLElement>('#heart-row')!;
const powerLed = app.querySelector<HTMLElement>('#power-led')!;
const toastEl = app.querySelector<HTMLElement>('#toast')!;
let toastTimer = 0;

function showToast(msg: string) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toastEl.classList.remove('show'), 2400);
}

function syncHeader() {
  coinPill.innerHTML = `${pxIcon('coin', 16)} <span>${state.coins}</span>`;
  heartRow.innerHTML = renderHearts(state.mood);
  powerLed.classList.toggle('off', state.powerUnit <= 0);
}

function switchTab(tab: Tab) {
  cleanupScreen();
  app.querySelectorAll<HTMLButtonElement>('.nav-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.tab === tab);
  });
  screen.scrollTop = 0;

  if (tab === 'room') {
    cleanupScreen = renderRoom(screen, state, showToast, syncHeader);
  } else if (tab === 'chat') {
    cleanupScreen = renderChat(screen, state, () => switchTab('settings'), syncHeader);
  } else if (tab === 'games') {
    cleanupScreen = renderGames(screen, state, showToast, syncHeader);
  } else if (tab === 'shop') {
    cleanupScreen = renderShop(screen, state, showToast, syncHeader);
  } else {
    cleanupScreen = renderSettings(screen, state, showToast, syncHeader);
  }
}

app.querySelectorAll<HTMLButtonElement>('.nav-btn').forEach((btn) => {
  btn.addEventListener('click', () => switchTab(btn.dataset.tab as Tab));
});

setInterval(() => {
  applyDecay(state, Date.now());
  saveState(state);
  syncHeader();
  window.dispatchEvent(new Event('xborg-decay'));
}, 60000);

syncHeader();
switchTab('room');
