export type ApiProvider = 'gemini' | 'groq' | 'openrouter';

export interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
  ts: number;
}

export interface AppState {
  hunger: number;
  hygiene: number;
  energy: number;
  mood: number;
  coins: number;
  sleeping: boolean;
  lampOn: boolean;
  powerUnit: number; // 0 = blackout (electricity cut!), 1-100 = active
  billDue: number;   // coins required to restore/top up electricity
  lastTick: number;
  equippedSkin: string;
  unlockedSkins: string[];
  unlockedGames: string[];
  wins: Record<string, number>;
  api: {
    provider: ApiProvider;
    apiKey: string;
    model: string;
  };
  sound: boolean;
  chat: ChatMessage[];
}

const STORAGE_KEY = 'xborg_pocket_pixel_v3';

export const DEFAULT_MODELS: Record<ApiProvider, string> = {
  gemini: 'gemini-2.5-flash',
  groq: 'llama-3.3-70b-versatile',
  openrouter: 'google/gemini-2.0-flash-exp:free',
};

export function clampStat(v: number): number {
  return Math.max(0, Math.min(100, Math.round(v)));
}

export function createDefaultState(): AppState {
  return {
    hunger: 75,
    hygiene: 80,
    energy: 82,
    mood: 88,
    coins: 120,
    sleeping: false,
    lampOn: true,
    powerUnit: 75,
    billDue: 30,
    lastTick: Date.now(),
    equippedSkin: 'costume_01',
    unlockedSkins: ['costume_01'],
    unlockedGames: ['dam-ular', 'ttt', 'congkak', 'carrom'],
    wins: {},
    api: {
      provider: 'gemini',
      apiKey: '',
      model: DEFAULT_MODELS.gemini,
    },
    sound: true,
    chat: [
      {
        role: 'assistant',
        text: 'Yo! Aku X.Borg! Jaga aku di setiap bilik — beli makanan & seret ke aku, gosok sabun di bilik mandi, seret aku ke katil, kerja baiki barang untuk bayar bil elektrik, atau lawan 10 game pixel!',
        ts: Date.now(),
      },
    ],
  };
}

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw) as Partial<AppState>;
    const def = createDefaultState();
    const state: AppState = {
      ...def,
      ...parsed,
      wins: { ...def.wins, ...(parsed.wins ?? {}) },
      api: { ...def.api, ...(parsed.api ?? {}) },
      unlockedSkins: Array.isArray(parsed.unlockedSkins) ? parsed.unlockedSkins : def.unlockedSkins,
      unlockedGames: Array.isArray(parsed.unlockedGames) ? parsed.unlockedGames : def.unlockedGames,
      chat: Array.isArray(parsed.chat) && parsed.chat.length ? parsed.chat.slice(-40) : def.chat,
    };
    applyDecay(state, Date.now());
    return state;
  } catch {
    return createDefaultState();
  }
}

export function saveState(state: AppState): void {
  try {
    state.lastTick = Date.now();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage unavailable
  }
}

export function applyDecay(state: AppState, now: number): void {
  const mins = Math.max(0, (now - (state.lastTick ?? now)) / 60000);
  if (mins < 1) return;
  const steps = Math.min(mins, 180);
  state.hunger = clampStat(state.hunger - steps * 0.25);
  state.hygiene = clampStat(state.hygiene - steps * 0.18);
  state.mood = clampStat(state.mood - steps * 0.15);
  state.energy = clampStat(
    state.sleeping ? state.energy + steps * 1.1 : state.energy - steps * 0.2
  );
  // Electricity drains slowly; lamp on drains slightly faster
  state.powerUnit = clampStat(state.powerUnit - steps * (state.lampOn ? 0.45 : 0.2));
  state.lastTick = now;
}

export function consumePower(state: AppState, amount: number): void {
  state.powerUnit = clampStat(state.powerUnit - amount);
}

export function payElectricityBill(state: AppState): boolean {
  if (state.coins < state.billDue) return false;
  state.coins -= state.billDue;
  state.powerUnit = 100;
  return true;
}

export function unlockItem(
  state: AppState,
  category: 'skin' | 'game',
  id: string,
  price: number
): boolean {
  const list = category === 'skin' ? state.unlockedSkins : state.unlockedGames;
  if (list.includes(id)) return true;
  if (state.coins < price) return false;
  state.coins -= price;
  list.push(id);
  if (category === 'skin') state.equippedSkin = id;
  return true;
}
