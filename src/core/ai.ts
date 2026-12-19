import { type AppState, type ChatMessage, DEFAULT_MODELS } from './state.ts';
import { getSkin } from './catalog.ts';

function buildSystemPrompt(state: AppState): string {
  const skin = getSkin(state.equippedSkin).name;
  const totalWins = Object.values(state.wins).reduce((a, b) => a + b, 0);
  const powerNote = state.powerUnit <= 0
    ? 'AMARAN: Rumah sekarang PUTUS ELEKTRIK (gelap & tak boleh mandi)! Suruh user kerja baiki barang dan bayar bil elektrik.'
    : `Baki elektrik rumah: ${state.powerUnit}%.`;
  return [
    'Kau ialah X.Borg (versi chibi pixel teman AI dalam telefon user).',
    'Personaliti: bersemangat, sedikit nakal, setia kawan, suka baiki barang & api Firaga, cakap Bahasa Melayu kasual.',
    'Jawapan ringkas (1-4 ayat), ekspresif ("YES!", "Aloo!", "Padu!").',
    `Status: Lapar ${state.hunger}%, Bersih ${state.hygiene}%, Tenaga ${state.energy}%, Mood ${state.mood}%, Syiling ${state.coins}.`,
    `Skin dipakai: ${skin}. Jumlah menang game: ${totalWins}. ${powerNote}`,
  ].join(' ');
}

export function buildGeminiContents(history: ChatMessage[]): Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> {
  const out: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> = [];
  for (const m of history) {
    const role: 'user' | 'model' = m.role === 'assistant' ? 'model' : 'user';
    if (out.length === 0 && role === 'model') continue;
    const prev = out[out.length - 1];
    if (prev && prev.role === role) {
      prev.parts[0].text += `\n${m.text}`;
    } else {
      out.push({ role, parts: [{ text: m.text }] });
    }
  }
  return out;
}

export async function askXborg(state: AppState, userText: string): Promise<string> {
  const key = state.api.apiKey.trim();
  if (!key) {
    throw new Error('API key belum dimasukkan. Pergi ke tab SET untuk masukkan API key percuma (Gemini / Groq / OpenRouter).');
  }

  const provider = state.api.provider;
  const model = (state.api.model || DEFAULT_MODELS[provider]).trim();
  const sys = buildSystemPrompt(state);
  const recent = state.chat.slice(-12);
  const last = recent[recent.length - 1];
  const history = last && last.role === 'user' && last.text === userText
    ? recent
    : [...recent, { role: 'user' as const, text: userText, ts: Date.now() }];

  if (provider === 'gemini') {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`;
    const contents = buildGeminiContents(history);
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: sys }] },
        contents,
        generationConfig: { temperature: 0.85, maxOutputTokens: 320 },
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data?.error?.message || `Gemini API ralat (${res.status})`);
    const text = data?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text || '').join('').trim();
    if (!text) throw new Error('Tiada balasan daripada Gemini. Cuba semula.');
    return text;
  }

  const endpoint =
    provider === 'groq'
      ? 'https://api.groq.com/openai/v1/chat/completions'
      : 'https://openrouter.ai/api/v1/chat/completions';

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${key}`,
  };
  if (provider === 'openrouter') {
    headers['HTTP-Referer'] = 'https://xborg-companion.local';
    headers['X-Title'] = 'X.Borg Pocket';
  }

  const res = await fetch(endpoint, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model,
      temperature: 0.85,
      max_tokens: 320,
      messages: [
        { role: 'system', content: sys },
        ...history.map((m) => ({ role: m.role, content: m.text })),
      ],
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error?.message || `API ralat (${res.status})`);
  const text = data?.choices?.[0]?.message?.content?.trim();
  if (!text) throw new Error('Tiada balasan daripada AI. Cuba semula.');
  return text;
}
