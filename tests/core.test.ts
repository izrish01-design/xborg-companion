import assert from 'node:assert/strict';
import { Chess } from 'chess.js';
import {
  applyDecay,
  clampStat,
  consumePower,
  createDefaultState,
  payElectricityBill,
  unlockItem,
} from '../src/core/state.ts';
import { GAMES, SKINS } from '../src/core/catalog.ts';
import { buildGeminiContents } from '../src/core/ai.ts';
import { resolveDamUlarMove } from '../src/games/damUlar.ts';
import { pickXborgChessMove } from '../src/games/chess.ts';

// 1. State clamp & decay
assert.equal(clampStat(120), 100);
assert.equal(clampStat(-5), 0);
const st = createDefaultState();
st.lastTick = 0;
applyDecay(st, 60 * 60000);
assert.ok(st.hunger < 75, 'Hunger should decay over time');
assert.ok(st.powerUnit < 75, 'Electricity should drain over time');

// 2. Electricity bill blackout & restore
consumePower(st, 100);
assert.equal(st.powerUnit, 0, 'Power should hit 0 on blackout');
st.coins = 10;
assert.equal(payElectricityBill(st), false, 'Cannot pay bill without enough coins');
st.coins = 50;
assert.equal(payElectricityBill(st), true, 'Bill payment succeeds with enough coins');
assert.equal(st.powerUnit, 100, 'Power restores to 100%');
assert.equal(st.coins, 20);

// 3. Dam Ular rules
assert.deepEqual(resolveDamUlarMove(1, 3), { next: 25, event: 'ladder' });
assert.deepEqual(resolveDamUlarMove(25, 2), { next: 5, event: 'snake' });
assert.deepEqual(resolveDamUlarMove(98, 5), { next: 98, event: 'bounce' });

// 4. Chess AI mate-in-1
const mateGame = new Chess();
mateGame.move('f3'); mateGame.move('e5'); mateGame.move('g4');
assert.equal(pickXborgChessMove(mateGame), 'Qh4#');

// 5. Gemini contents alternating & user-first
const gem = buildGeminiContents([
  { role: 'assistant', text: 'Yo!', ts: 1 },
  { role: 'user', text: 'Hai', ts: 2 },
  { role: 'user', text: 'Apa khabar?', ts: 3 },
  { role: 'assistant', text: 'Mantap!', ts: 4 },
  { role: 'user', text: 'Jom game', ts: 5 },
]);
assert.equal(gem.length, 3);
assert.equal(gem[0].role, 'user');

// 6. Catalog: 40 real pixel skins & 10 games (including Congkak)
assert.equal(SKINS.length, 40, 'Must have all 40 pixel skins');
assert.equal(GAMES.length, 10, 'Must have 10 pixel mini-games');
assert.ok(GAMES.some((g) => g.id === 'congkak'), 'Congkak must be included');

const econ = createDefaultState();
econ.coins = 100;
assert.equal(unlockItem(econ, 'skin', 'costume_03', 90), true);
assert.equal(econ.equippedSkin, 'costume_03');
assert.equal(econ.coins, 10);
assert.equal(unlockItem(econ, 'game', 'connect4', 60), false);

console.log('ALL CORE TESTS PASSED');
