import { ApiProvider, AppState, DEFAULT_MODELS, saveState } from './core/state';

export function renderSettings(
  container: HTMLElement,
  state: AppState,
  toast: (msg: string) => void,
  onStateChange: () => void
): () => void {
  container.innerHTML = `
    <div class="page-pad">
      <div>
        <h2 class="section-title">Tetapan AI & Aplikasi</h2>
        <p class="section-sub">API key disimpan dalam telefon sahaja — tiada server luar.</p>
      </div>

      <div class="field">
        <label for="api-provider">Penyedia AI Percuma</label>
        <select id="api-provider">
          <option value="gemini" ${state.api.provider === 'gemini' ? 'selected' : ''}>Google Gemini (Free Tier — Disyorkan)</option>
          <option value="groq" ${state.api.provider === 'groq' ? 'selected' : ''}>Groq (Laju & Percuma)</option>
          <option value="openrouter" ${state.api.provider === 'openrouter' ? 'selected' : ''}>OpenRouter (Model :free)</option>
        </select>
      </div>

      <div class="field">
        <label for="api-key">API Key</label>
        <input id="api-key" type="password" placeholder="Tampal API key di sini..." autocomplete="off" />
        <div class="hint">
          Dapatkan Gemini API key percuma di <strong>aistudio.google.com/apikey</strong> (atau console.groq.com untuk Groq).
        </div>
      </div>

      <div class="field">
        <label for="api-model">Nama Model</label>
        <input id="api-model" type="text" />
      </div>

      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <button class="btn btn-primary" id="save-api" style="flex:1;">Simpan API Key</button>
        <button class="btn" id="toggle-sound">${state.sound ? '🔊 Bunyi: ON' : '🔇 Bunyi: OFF'}</button>
      </div>

      <div style="border-top:1px solid var(--border);padding-top:12px;display:flex;gap:8px;">
        <button class="btn" id="clear-chat" style="flex:1;">Padam Sejarah Chat</button>
      </div>
    </div>
  `;

  const provEl = container.querySelector<HTMLSelectElement>('#api-provider')!;
  const keyEl = container.querySelector<HTMLInputElement>('#api-key')!;
  const modelEl = container.querySelector<HTMLInputElement>('#api-model')!;
  const soundBtn = container.querySelector<HTMLButtonElement>('#toggle-sound')!;
  keyEl.value = state.api.apiKey;
  modelEl.value = state.api.model;

  provEl.addEventListener('change', () => {
    const p = provEl.value as ApiProvider;
    modelEl.value = DEFAULT_MODELS[p];
  });

  container.querySelector('#save-api')?.addEventListener('click', () => {
    const p = provEl.value as ApiProvider;
    state.api.provider = p;
    state.api.apiKey = keyEl.value.trim();
    state.api.model = modelEl.value.trim() || DEFAULT_MODELS[p];
    saveState(state);
    onStateChange();
    toast('API key disimpan!');
  });

  soundBtn.addEventListener('click', () => {
    state.sound = !state.sound;
    soundBtn.textContent = state.sound ? '🔊 Bunyi: ON' : '🔇 Bunyi: OFF';
    saveState(state);
  });

  container.querySelector('#clear-chat')?.addEventListener('click', () => {
    state.chat = [
      {
        role: 'assistant',
        text: 'Sejarah chat dah bersih! Jom sembang baru, bos!',
        ts: Date.now(),
      },
    ];
    saveState(state);
    toast('Sejarah chat dipadam.');
  });

  return () => {};
}
