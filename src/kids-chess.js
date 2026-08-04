const STORAGE_KEY = 'kids-chess-stats';

const PIECES = {
  wK: { emoji: '👑', name: 'Raja', color: 'w', height: 5 },
  wQ: { emoji: '👸', name: 'Ratu', color: 'w', height: 4 },
  wR: { emoji: '🏰', name: 'Benteng', color: 'w', height: 3 },
  wB: { emoji: '⛪', name: 'Gajah', color: 'w', height: 3 },
  wN: { emoji: '🐴', name: 'Kuda', color: 'w', height: 3 },
  wP: { emoji: '🐣', name: 'Pion', color: 'w', height: 2 },
  bK: { emoji: '🤴', name: 'Raja', color: 'b', height: 5 },
  bQ: { emoji: '🦸', name: 'Ratu', color: 'b', height: 4 },
  bR: { emoji: '🏯', name: 'Benteng', color: 'b', height: 3 },
  bB: { emoji: '🗼', name: 'Gajah', color: 'b', height: 3 },
  bN: { emoji: '🦄', name: 'Kuda', color: 'b', height: 3 },
  bP: { emoji: '🐥', name: 'Pion', color: 'b', height: 2 },
};

const PROMOTE_CHOICES = [
  { type: 'Q', label: 'Ratu' },
  { type: 'R', label: 'Benteng' },
  { type: 'B', label: 'Gajah' },
  { type: 'N', label: 'Kuda' },
];

const START_FEN_ROWS = [
  ['bR', 'bN', 'bB', 'bQ', 'bK', 'bB', 'bN', 'bR'],
  ['bP', 'bP', 'bP', 'bP', 'bP', 'bP', 'bP', 'bP'],
  [null, null, null, null, null, null, null, null],
  [null, null, null, null, null, null, null, null],
  [null, null, null, null, null, null, null, null],
  [null, null, null, null, null, null, null, null],
  ['wP', 'wP', 'wP', 'wP', 'wP', 'wP', 'wP', 'wP'],
  ['wR', 'wN', 'wB', 'wQ', 'wK', 'wB', 'wN', 'wR'],
];

export class KidsChessGame {
  constructor(container, onExit) {
    this.container = container;
    this.onExit = onExit;
    this.screen = 'menu';
    this.stats = this.loadStats();
    this.resetState(false);
    this.render();
  }

  loadStats() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch {}
    return { lastWinner: null, wins: { w: 0, b: 0, draw: 0 } };
  }

  saveStats() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(this.stats));
  }

  resetState(keepScreen = true) {
    this.board = cloneBoard(START_FEN_ROWS);
    this.selected = null;
    this.turn = 'w';
    this.message = '';
    this.gameOver = null;
    this.inCheck = null;
    this.pendingPromotion = null;
    this.lastMove = null;
    this.captured = { w: [], b: [] };
    this.moveCount = 0;
    if (!keepScreen) this.screen = 'menu';
  }

  resetBoard() {
    this.resetState(true);
    this.render();
  }

  cellAt(row, col) {
    return this.board[row]?.[col] ?? null;
  }

  pieceColor(piece) {
    return piece ? PIECES[piece]?.color : null;
  }

  findKing(color, board = this.board) {
    const king = color === 'w' ? 'wK' : 'bK';
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        if (board[r][c] === king) return [r, c];
      }
    }
    return null;
  }

  getRawMoves(row, col, piece, board = this.board) {
    const moves = [];
    const type = piece.slice(1);
    const color = this.pieceColor(piece);

    const addTarget = (r, c, slide = false) => {
      if (r < 0 || r > 7 || c < 0 || c > 7) return slide ? 'stop' : null;
      const target = board[r][c];
      if (!target) {
        moves.push([r, c]);
        return slide ? 'continue' : null;
      }
      if (this.pieceColor(target) !== color) moves.push([r, c]);
      return 'stop';
    };

    if (type === 'P') {
      const forward = color === 'w' ? -1 : 1;
      const startRow = color === 'w' ? 6 : 1;
      if (this.isEmptyOn(row + forward, col, board)) {
        moves.push([row + forward, col]);
        if (row === startRow && this.isEmptyOn(row + forward * 2, col, board)) {
          moves.push([row + forward * 2, col]);
        }
      }
      for (const dc of [-1, 1]) {
        const r = row + forward;
        const c = col + dc;
        if (r >= 0 && r < 8 && c >= 0 && c < 8) {
          const target = board[r][c];
          if (target && this.pieceColor(target) !== color) moves.push([r, c]);
        }
      }
      return moves;
    }

    if (type === 'N') {
      for (const [dr, dc] of [
        [-2, -1],
        [-2, 1],
        [-1, -2],
        [-1, 2],
        [1, -2],
        [1, 2],
        [2, -1],
        [2, 1],
      ]) {
        addTarget(row + dr, col + dc);
      }
      return moves;
    }

    if (type === 'K') {
      for (const [dr, dc] of [
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1],
        [-1, -1],
        [-1, 1],
        [1, -1],
        [1, 1],
      ]) {
        addTarget(row + dr, col + dc);
      }
      return moves;
    }

    const lineDirs =
      type === 'Q'
        ? [
            [-1, 0],
            [1, 0],
            [0, -1],
            [0, 1],
            [-1, -1],
            [-1, 1],
            [1, -1],
            [1, 1],
          ]
        : type === 'R'
          ? [
              [-1, 0],
              [1, 0],
              [0, -1],
              [0, 1],
            ]
          : [
              [-1, -1],
              [-1, 1],
              [1, -1],
              [1, 1],
            ];

    for (const [dr, dc] of lineDirs) {
      let r = row + dr;
      let c = col + dc;
      while (r >= 0 && r < 8 && c >= 0 && c < 8) {
        const status = addTarget(r, c, true);
        if (status === 'stop') break;
        r += dr;
        c += dc;
      }
    }
    return moves;
  }

  isEmptyOn(row, col, board) {
    return row >= 0 && row < 8 && col >= 0 && col < 8 && !board[row][col];
  }

  applyMove(board, fromR, fromC, toR, toC) {
    const next = board.map((row) => [...row]);
    next[toR][toC] = next[fromR][fromC];
    next[fromR][fromC] = null;
    return next;
  }

  isSquareAttacked(row, col, byColor, board = this.board) {
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const piece = board[r][c];
        if (!piece || this.pieceColor(piece) !== byColor) continue;
        const moves = this.getRawMoves(r, c, piece, board);
        if (moves.some(([mr, mc]) => mr === row && mc === col)) return true;
      }
    }
    return false;
  }

  isInCheck(color, board = this.board) {
    const king = this.findKing(color, board);
    if (!king) return true;
    const opp = color === 'w' ? 'b' : 'w';
    return this.isSquareAttacked(king[0], king[1], opp, board);
  }

  getLegalMoves(row, col, board = this.board) {
    const piece = board[row][col];
    if (!piece) return [];
    const color = this.pieceColor(piece);
    return this.getRawMoves(row, col, piece, board).filter(([toR, toC]) => {
      const next = this.applyMove(board, row, col, toR, toC);
      return !this.isInCheck(color, next);
    });
  }

  hasAnyLegalMove(color, board = this.board) {
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const piece = board[r][c];
        if (piece && this.pieceColor(piece) === color) {
          if (this.getLegalMoves(r, c, board).length > 0) return true;
        }
      }
    }
    return false;
  }

  needsPromotion(piece, toRow) {
    if (!piece || piece.slice(1) !== 'P') return false;
    const color = this.pieceColor(piece);
    return (color === 'w' && toRow === 0) || (color === 'b' && toRow === 7);
  }

  recordResult(winner, reason) {
    const key = winner === 'draw' ? 'draw' : winner;
    this.stats.wins[key] = (this.stats.wins[key] || 0) + 1;
    this.stats.lastWinner = {
      winner,
      reason,
      at: Date.now(),
      moves: this.moveCount,
    };
    this.saveStats();
  }

  finishAfterMove(moving, captured, msgBase) {
    const nextTurn = this.turn === 'w' ? 'b' : 'w';

    if (captured === 'wK' || captured === 'bK') {
      this.gameOver = { winner: this.turn, reason: 'king' };
      this.message = `👑 SKAK MAT! ${this.turn === 'w' ? 'Putih' : 'Hitam'} menang!`;
      this.recordResult(this.turn, 'king');
      this.render();
      return;
    }

    let msg = msgBase;
    if (captured === 'wQ' || captured === 'bQ') {
      msg = `💥 RATU DIMANGSA! ${PIECES[moving].emoji} makan ${PIECES[captured].emoji}!`;
    }

    this.turn = nextTurn;

    if (!this.findKing(this.turn)) {
      const winner = this.turn === 'w' ? 'b' : 'w';
      this.gameOver = { winner, reason: 'king' };
      this.message = '🏆 Raja lawan tertangkap — MENANG!';
      this.recordResult(winner, 'king');
      this.render();
      return;
    }

    const opponentInCheck = this.isInCheck(this.turn);
    this.inCheck = opponentInCheck ? this.turn : null;

    if (opponentInCheck && !this.hasAnyLegalMove(this.turn)) {
      const winner = this.turn === 'w' ? 'b' : 'w';
      this.gameOver = { winner, reason: 'checkmate' };
      this.message = `♟️ SKAK MAT! ${winner === 'w' ? '⚪ Putih' : '⚫ Hitam'} menang!`;
      this.recordResult(winner, 'checkmate');
    } else if (opponentInCheck) {
      this.message = `⚠️ SKAK! ${msg}`;
    } else if (!this.hasAnyLegalMove(this.turn)) {
      this.gameOver = { winner: 'draw', reason: 'stalemate' };
      this.message = '🤝 Seri — tidak ada gerakan legal!';
      this.recordResult('draw', 'stalemate');
    } else {
      this.message = msg;
    }

    this.render();
  }

  onSquareClick(row, col) {
    if (this.gameOver || this.pendingPromotion) return;

    const piece = this.board[row][col];
    if (this.selected) {
      const [sr, sc] = this.selected;
      const moves = this.getLegalMoves(sr, sc);
      const isMove = moves.some(([r, c]) => r === row && c === col);
      if (isMove) {
        const moving = this.board[sr][sc];
        const captured = this.board[row][col];
        this.board[row][col] = moving;
        this.board[sr][sc] = null;
        this.selected = null;
        this.lastMove = { from: [sr, sc], to: [row, col] };
        this.moveCount += 1;

        if (captured) {
          const side = this.pieceColor(moving);
          this.captured[side].push(captured);
        }

        if (this.needsPromotion(moving, row)) {
          this.pendingPromotion = { row, col, color: this.pieceColor(moving), captured, moving };
          this.message = '✨ Pion naik pangkat! Pilih bidak baru';
          this.render();
          return;
        }

        const msg = captured
          ? `${PIECES[moving].name} makan ${PIECES[captured].name}!`
          : `${PIECES[moving].name} pindah ✓`;
        this.finishAfterMove(moving, captured, msg);
        return;
      }
      if (piece && this.pieceColor(piece) === this.turn) {
        this.selected = [row, col];
        this.message = `Pilih kotak untuk ${PIECES[piece].name}`;
        this.render();
        return;
      }
      this.selected = null;
      this.message = this.inCheck === this.turn ? '⚠️ Kamu dalam SKAK — lindungi Raja!' : '';
      this.render();
      return;
    }

    if (piece && this.pieceColor(piece) === this.turn) {
      const legal = this.getLegalMoves(row, col);
      if (legal.length === 0) {
        this.message = `${PIECES[piece].name} tidak bisa bergerak (SKAK?)`;
        this.render();
        return;
      }
      this.selected = [row, col];
      this.message = `Gerakkan ${PIECES[piece].emoji} ${PIECES[piece].name}`;
      this.render();
    }
  }

  choosePromotion(type) {
    if (!this.pendingPromotion) return;
    const { row, col, color, captured, moving } = this.pendingPromotion;
    const promoted = `${color}${type}`;
    this.board[row][col] = promoted;
    this.pendingPromotion = null;
    const msg = `🎉 Pion jadi ${PIECES[promoted].name}!`;
    this.finishAfterMove(promoted, captured, msg);
  }

  formatLastWinner() {
    const last = this.stats.lastWinner;
    if (!last) return null;
    if (last.winner === 'draw') return '🤝 Partai terakhir: Seri';
    const name = last.winner === 'w' ? '⚪ Putih' : '⚫ Hitam';
    const reason =
      last.reason === 'checkmate' ? 'skak mat' : last.reason === 'king' ? 'raja tertangkap' : 'menang';
    return `🏆 Terakhir menang: ${name} (${reason})`;
  }

  renderCapturedStrip(side) {
    const pieces = this.captured[side];
    if (!pieces.length) return '<span class="chess-cap-empty">—</span>';
    return pieces.map((p) => `<span class="chess-cap-piece">${PIECES[p].emoji}</span>`).join('');
  }

  render() {
    if (this.screen === 'menu') this.renderMenu();
    else this.renderPlay();
  }

  renderMenu() {
    const last = this.formatLastWinner();
    const { w = 0, b = 0, draw = 0 } = this.stats.wins || {};
    this.container.innerHTML = `
      <div class="screen menu-screen chess-menu-screen">
        <div class="menu-bg chess-menu-bg"></div>
        <div class="menu-content menu-wide">
          <div class="logo chess-logo-3d">♟️</div>
          <h1>Catur Anak</h1>
          <p class="subtitle">Usia 4–10 tahun · papan 3D & aturan skak</p>
          ${
            last
              ? `<div class="chess-last-winner">${last}</div>`
              : `<div class="chess-last-winner muted">Belum ada pemenang — ayo main!</div>`
          }
          <div class="chess-score-row">
            <div class="chess-score-pill"><span>⚪</span><strong>${w}</strong><small>Putih</small></div>
            <div class="chess-score-pill"><span>🤝</span><strong>${draw}</strong><small>Seri</small></div>
            <div class="chess-score-pill"><span>⚫</span><strong>${b}</strong><small>Hitam</small></div>
          </div>
          <div class="rules-box">
            <div class="rule-item"><span>👆</span> Ketuk bidak, lalu kotak tujuan</div>
            <div class="rule-item"><span>🐣</span> <strong>Pion</strong> sampai ujung → pilih jadi Ratu / Benteng / Gajah / Kuda</div>
            <div class="rule-item"><span>⚠️</span> <strong>Skak</strong> = Raja terancam — harus dilindungi!</div>
            <div class="rule-item"><span>♟️</span> <strong>Skak mat</strong> = Raja tertangkap, game selesai</div>
          </div>
          <button class="btn btn-primary" data-action="play">Mulai Bermain</button>
          <button class="btn btn-ghost" data-action="exit">← Kembali ke Menu</button>
        </div>
      </div>
    `;
    this.bindMenu();
  }

  renderPlay() {
    let highlightMoves = [];
    if (this.selected && !this.gameOver && !this.pendingPromotion) {
      highlightMoves = this.getLegalMoves(this.selected[0], this.selected[1]);
    }

    const kingPos = this.inCheck ? this.findKing(this.inCheck) : null;
    const files = 'abcdefgh';

    const rows = this.board
      .map((row, r) => {
        const cells = row
          .map((piece, c) => {
            const light = (r + c) % 2 === 0;
            const selected = this.selected && this.selected[0] === r && this.selected[1] === c;
            const hint = highlightMoves.some(([hr, hc]) => hr === r && hc === c);
            const kingCheck = kingPos && kingPos[0] === r && kingPos[1] === c;
            const isLastFrom =
              this.lastMove && this.lastMove.from[0] === r && this.lastMove.from[1] === c;
            const isLastTo = this.lastMove && this.lastMove.to[0] === r && this.lastMove.to[1] === c;
            const info = piece ? PIECES[piece] : null;
            const canCapture = hint && piece;
            return `
              <button
                class="chess-cell ${light ? 'light' : 'dark'} ${selected ? 'selected' : ''} ${hint ? 'hint' : ''} ${canCapture ? 'capture' : ''} ${kingCheck ? 'in-check' : ''} ${isLastFrom || isLastTo ? 'last-move' : ''}"
                data-row="${r}" data-col="${c}"
                aria-label="${info ? info.name : 'kosong'} ${files[c]}${8 - r}"
              >
                ${r === 7 ? `<span class="chess-file">${files[c]}</span>` : ''}
                ${c === 0 ? `<span class="chess-rank">${8 - r}</span>` : ''}
                ${
                  info
                    ? `<span class="chess-piece h${info.height} ${info.color === 'w' ? 'white' : 'black'}">${info.emoji}</span>`
                    : ''
                }
                ${hint && !piece ? '<span class="chess-dot"></span>' : ''}
                ${canCapture ? '<span class="chess-capture-ring"></span>' : ''}
              </button>
            `;
          })
          .join('');
        return `<div class="chess-row">${cells}</div>`;
      })
      .join('');

    const turnLabel = this.turn === 'w' ? '⚪ Putih' : '⚫ Hitam';
    const checkBanner =
      this.inCheck && !this.gameOver
        ? `<div class="chess-check-banner">⚠️ SKAK! Lindungi Raja ${this.inCheck === 'w' ? 'Putih' : 'Hitam'}!</div>`
        : '';

    const lastHint = this.formatLastWinner();

    const promotionOverlay = this.pendingPromotion
      ? `
      <div class="chess-overlay chess-promo-overlay">
        <div class="chess-overlay-card chess-promo-card">
          <div class="chess-overlay-icon">✨</div>
          <h3>Pion Naik Pangkat!</h3>
          <p>Pilih bidak baru — seperti catur beneran</p>
          <div class="chess-promo-choices">
            ${PROMOTE_CHOICES.map((choice) => {
              const key = `${this.pendingPromotion.color}${choice.type}`;
              return `
                <button class="chess-promo-btn" data-promote="${choice.type}">
                  <span class="chess-promo-emoji">${PIECES[key].emoji}</span>
                  <span>${choice.label}</span>
                </button>
              `;
            }).join('')}
          </div>
        </div>
      </div>
    `
      : '';

    const overlay = this.gameOver
      ? `
      <div class="chess-overlay">
        <div class="chess-overlay-card">
          <div class="chess-overlay-icon">${this.gameOver.winner === 'draw' ? '🤝' : '🏆'}</div>
          <h3>${this.gameOver.winner === 'draw' ? 'Seri!' : 'Selamat!'}</h3>
          <p>${this.message}</p>
          <p class="chess-overlay-sub">${this.moveCount} langkah</p>
          <button class="btn btn-primary" data-action="reset">Main Lagi</button>
          <button class="btn btn-ghost" data-action="back">Menu</button>
        </div>
      </div>
    `
      : '';

    this.container.innerHTML = `
      <div class="screen chess-play-screen">
        <header class="top-bar">
          <button class="btn-icon" data-action="back">←</button>
          <div class="level-info">
            <span class="level-badge chess-badge">Catur 3D</span>
            <span class="tier-label chess-turn-pill ${this.turn === 'w' ? 'turn-w' : 'turn-b'}">Giliran: ${turnLabel}</span>
          </div>
          <button class="btn-icon chess-reset" data-action="reset" title="Reset">↺</button>
        </header>
        ${checkBanner}
        ${lastHint ? `<div class="chess-last-bar">${lastHint}</div>` : ''}
        <div class="chess-message">${this.message || 'Ketuk bidak untuk mulai'}</div>
        <div class="chess-captured-row">
          <div class="chess-captured side-b" title="Dimakan Hitam">${this.renderCapturedStrip('b')}</div>
          <div class="chess-captured side-w" title="Dimakan Putih">${this.renderCapturedStrip('w')}</div>
        </div>
        <div class="chess-board-wrap">
          <div class="chess-stage">
            <div class="chess-board-shadow"></div>
            <div class="chess-board-3d">
              <div class="chess-board-frame">
                <div class="chess-board">${rows}</div>
              </div>
            </div>
          </div>
        </div>
        <div class="chess-legend">
          <span>👑 Raja</span><span>👸 Ratu</span><span>🐣 Naik pangkat</span><span>♟️ Skak mat</span>
        </div>
        ${promotionOverlay}
        ${overlay}
      </div>
    `;

    this.container.querySelectorAll('.chess-cell').forEach((btn) => {
      btn.addEventListener('click', () =>
        this.onSquareClick(Number(btn.dataset.row), Number(btn.dataset.col))
      );
    });
    this.container.querySelectorAll('[data-promote]').forEach((el) => {
      el.addEventListener('click', () => this.choosePromotion(el.dataset.promote));
    });
    this.container.querySelectorAll('[data-action]').forEach((el) => {
      el.addEventListener('click', () => {
        if (el.dataset.action === 'back') {
          this.screen = 'menu';
          this.resetState(false);
          this.render();
        } else if (el.dataset.action === 'reset') this.resetBoard();
        else if (el.dataset.action === 'play') {
          this.screen = 'play';
          this.resetBoard();
        } else if (el.dataset.action === 'exit') this.onExit?.();
      });
    });
  }

  bindMenu() {
    this.container.querySelectorAll('[data-action]').forEach((el) => {
      el.addEventListener('click', () => {
        if (el.dataset.action === 'play') {
          this.screen = 'play';
          this.resetBoard();
        } else if (el.dataset.action === 'exit') this.onExit?.();
      });
    });
  }

  destroy() {}
}

function cloneBoard(rows) {
  return rows.map((r) => [...r]);
}
