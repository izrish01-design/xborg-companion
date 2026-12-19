import { Chess, type Square } from 'chess.js';
import { type AppState, clampStat, saveState } from '../core/state.ts';
import { playSfx } from '../core/sfx.ts';
import { bindXborgHud, renderXborgHudHtml } from './xborgHud.ts';

const GLYPHS: Record<string, string> = {
  wp: '♙', wn: '♘', wb: '♗', wr: '♖', wq: '♕', wk: '♔',
  bp: '♟', bn: '♞', bb: '♝', br: '♜', bq: '♛', bk: '♚',
};

const PIECE_VAL: Record<string, number> = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 20000 };

export function evaluateBoard(game: Chess): number {
  let score = 0;
  const board = game.board();
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const sq = board[r][c];
      if (!sq) continue;
      const centerBonus = (r >= 2 && r <= 5 && c >= 2 && c <= 5) ? 14 : 0;
      const val = (PIECE_VAL[sq.type] || 0) + centerBonus;
      score += sq.color === 'b' ? val : -val;
    }
  }
  return score;
}

export function pickXborgChessMove(game: Chess): string | null {
  const moves = game.moves();
  if (!moves.length) return null;

  let bestMove = moves[0];
  let bestScore = -Infinity;

  for (const m of moves) {
    game.move(m);
    let score: number;
    if (game.isCheckmate()) {
      score = 99999;
    } else {
      const replies = game.moves();
      if (!replies.length) {
        score = 0;
      } else {
        let worst = Infinity;
        for (const r of replies) {
          game.move(r);
          const ev = game.isCheckmate() ? -99999 : evaluateBoard(game);
          game.undo();
          if (ev < worst) worst = ev;
        }
        score = worst;
      }
    }
    game.undo();
    score += Math.random() * 4;
    if (score > bestScore) {
      bestScore = score;
      bestMove = m;
    }
  }
  return bestMove;
}

export function renderChess(
  container: HTMLElement,
  state: AppState,
  onBack: () => void,
  onStateChange: () => void
): () => void {
  const game = new Chess();
  let selected: Square | null = null;
  let legalTargets = new Set<string>();
  let lastFrom = '';
  let lastTo = '';
  let thinking = false;
  let timerId = 0;

  container.innerHTML = `
    <div class="game-stage">
      <div class="game-header">
        <button class="btn" id="ch-back">← Kembali</button>
        <strong class="font-display">♟️ Catur Cozy</strong>
        <button class="btn" id="ch-reset">Ulang</button>
      </div>
      ${renderXborgHudHtml(state, 'Kau main Putih! Tunjukkan strategi terbaik kau!')}
      <div class="chess-grid" id="ch-board"></div>
    </div>
  `;

  const hud = bindXborgHud(container);
  const boardEl = container.querySelector<HTMLElement>('#ch-board')!;

  function checkGameEnd(): boolean {
    if (!game.isGameOver()) return false;
    if (game.isCheckmate()) {
      const playerWon = game.turn() === 'b';
      if (playerWon) {
        state.coins += 40;
        state.wins.chess = (state.wins.chess || 0) + 1;
        state.mood = clampStat(state.mood + 10);
        playSfx('win', state.sound);
        hud.react('aloo', 'Aloo!! Checkmate! Kau memang Grandmaster! (+40 🪙)');
      } else {
        state.mood = clampStat(state.mood + 12);
        playSfx('lose', state.sound);
        hud.react('yes', 'YESSS! 🔥 Checkmate! Otak Firaga menang lagi!');
      }
      saveState(state);
      onStateChange();
    } else {
      hud.react('idle', 'Seri (Draw)! Jom pusingan lagi satu!');
    }
    return true;
  }

  function draw() {
    const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
    let html = '';
    for (let r = 8; r >= 1; r--) {
      for (let c = 0; c < 8; c++) {
        const sq = `${files[c]}${r}` as Square;
        const piece = game.get(sq);
        const isLight = (r + c) % 2 === 1;
        const cls = [
          'chess-sq',
          isLight ? 'light' : 'dark',
          selected === sq ? 'selected' : '',
          sq === lastFrom || sq === lastTo ? 'last-move' : '',
          legalTargets.has(sq) ? 'legal' : '',
          piece ? 'has-piece' : '',
        ].filter(Boolean).join(' ');
        const glyph = piece ? GLYPHS[`${piece.color}${piece.type}`] : '';
        html += `<button class="${cls}" data-sq="${sq}" aria-label="${sq}">${glyph}</button>`;
      }
    }
    boardEl.innerHTML = html;
  }

  boardEl.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-sq]');
    if (!btn || thinking || game.isGameOver() || game.turn() !== 'w') return;
    const sq = btn.dataset.sq as Square;

    if (selected && legalTargets.has(sq)) {
      const move = game.move({ from: selected, to: sq, promotion: 'q' });
      if (move) {
        lastFrom = move.from;
        lastTo = move.to;
        selected = null;
        legalTargets.clear();
        playSfx('move', state.sound);
        draw();

        if (!checkGameEnd()) {
          thinking = true;
          if (move.captured) hud.react('aloo', 'Aloo! Buah aku kena makan! Kejap aku balas...');
          else hud.react('idle', 'Hmm... langkah menarik. Kejap aku fikir...');

          timerId = window.setTimeout(() => {
            const botMoveSan = pickXborgChessMove(game);
            if (botMoveSan) {
              const bm = game.move(botMoveSan);
              if (bm) {
                lastFrom = bm.from;
                lastTo = bm.to;
                if (game.inCheck()) hud.react('yes', 'YES! Check!! Jaga raja kau!');
                else if (bm.captured) hud.react('yes', 'YES! Haha aku makan buah kau!');
                else hud.react('idle', 'Giliran kau pula!');
              }
              playSfx('move', state.sound);
            }
            thinking = false;
            draw();
            checkGameEnd();
          }, 340);
        }
        return;
      }
    }

    const piece = game.get(sq);
    if (piece && piece.color === 'w') {
      selected = sq;
      legalTargets = new Set(game.moves({ square: sq, verbose: true }).map((m) => m.to));
    } else {
      selected = null;
      legalTargets.clear();
    }
    draw();
  });

  container.querySelector('#ch-reset')?.addEventListener('click', () => {
    clearTimeout(timerId);
    game.reset();
    selected = null;
    legalTargets.clear();
    lastFrom = '';
    lastTo = '';
    thinking = false;
    hud.react('yes', 'Permainan baru! Jom uji minda!');
    draw();
  });

  container.querySelector('#ch-back')?.addEventListener('click', () => {
    clearTimeout(timerId);
    onBack();
  });

  draw();
  return () => clearTimeout(timerId);
}
