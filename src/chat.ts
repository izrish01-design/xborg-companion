import { type AppState, clampStat, saveState } from './core/state.ts';
import { getSkin } from './core/catalog.ts';
import { askXborg } from './core/ai.ts';
import { playSfx } from './core/sfx.ts';

function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
}

export function renderChat(
  container: HTMLElement,
  state: AppState,
  onOpenSettings: () => void,
  onStateChange: () => void
): () => void {
  let busy = false;
  const skin = getSkin(state.equippedSkin);
  const hasKey = Boolean(state.api.apiKey.trim());

  container.innerHTML = `
    <div class="chat-wrap">
      <div class="xborg-hud">
        <div class="xborg-hud-avatar" id="chat-xb-av">
          <img src="${skin.sprite}" alt="X.Borg" />
        </div>
        <div style="flex:1;min-width:0;">
          <div class="xborg-hud-tag">CPU: X.BORG • ${skin.name}</div>
          <div class="xborg-hud-text" id="chat-xb-status">Tanya apa je, aku sedia sembang!</div>
        </div>
      </div>

      ${hasKey ? '' : `
        <div class="chat-banner">
          <span>Belum ada API key percuma.</span>
          <button class="btn btn-primary" id="go-key" style="min-height:44px;padding:6px 10px;">MASUK KEY</button>
        </div>
      `}
      <div class="chat-list" id="chat-list"></div>
      <form class="chat-input-bar" id="chat-form">
        <input class="chat-input" id="chat-input" type="text" placeholder="Sembang dengan X.Borg..." autocomplete="off" />
        <button class="btn btn-primary" type="submit" id="chat-send">HANTAR</button>
      </form>
    </div>
  `;

  const list = container.querySelector<HTMLElement>('#chat-list')!;
  const form = container.querySelector<HTMLFormElement>('#chat-form')!;
  const input = container.querySelector<HTMLInputElement>('#chat-input')!;
  const sendBtn = container.querySelector<HTMLButtonElement>('#chat-send')!;
  const avEl = container.querySelector<HTMLElement>('#chat-xb-av')!;
  const statusEl = container.querySelector<HTMLElement>('#chat-xb-status')!;
  container.querySelector('#go-key')?.addEventListener('click', onOpenSettings);

  function drawMessages(typing = false) {
    list.innerHTML = state.chat
      .map(
        (m) => `
        <div class="msg ${m.role === 'user' ? 'user' : 'bot'}">
          <div class="msg-meta">${m.role === 'user' ? 'KAU' : 'X.BORG'}</div>
          <div>${esc(m.text)}</div>
        </div>
      `
      )
      .join('') + (typing ? `<div class="msg bot"><div class="msg-meta">X.BORG</div><div>Sedang menaip...</div></div>` : '');
    list.scrollTop = list.scrollHeight;
  }

  drawMessages();

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (busy) return;
    const text = input.value.trim();
    if (!text) return;

    input.value = '';
    busy = true;
    sendBtn.disabled = true;
    avEl.classList.remove('react-yes', 'react-aloo');
    avEl.classList.add('react-talk');
    statusEl.textContent = 'Hmm, kejap aku balas...';

    state.chat.push({ role: 'user', text, ts: Date.now() });
    state.chat = state.chat.slice(-40);
    saveState(state);
    playSfx('tap', state.sound);
    drawMessages(true);

    try {
      const reply = await askXborg(state, text);
      state.chat.push({ role: 'assistant', text: reply, ts: Date.now() });
      state.mood = clampStat(state.mood + 4);
      state.coins += 2;
      playSfx('move', state.sound);
      avEl.classList.remove('react-talk');
      avEl.classList.add('react-yes');
      statusEl.textContent = 'YES! Best sembang dengan kau! (+2 syiling)';
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal hubungi AI.';
      state.chat.push({ role: 'assistant', text: msg, ts: Date.now() });
      playSfx('lose', state.sound);
      avEl.classList.remove('react-talk');
      avEl.classList.add('react-aloo');
      statusEl.textContent = 'Aloo... semak API key di tab SET!';
    } finally {
      state.chat = state.chat.slice(-40);
      saveState(state);
      busy = false;
      sendBtn.disabled = false;
      drawMessages(false);
      onStateChange();
    }
  });

  return () => {};
}
