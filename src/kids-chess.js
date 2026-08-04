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
    this.players = {
      w: { name: 'Putih', emoji: '⚪' },
      b: { name: 'Hitam', emoji: '⚫' },
    };
    this.passBanner = null;
    this.passTimer = null;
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
    this.passBanner = null;
    if (this.passTimer) {
      clearTimeout(this.passTimer);
      this.passTimer = null;
    }
    if (!keepScreen) this.screen = 'menu';
  }

  resetBoard() {
    this.resetState(true);
    this.message = `${this.playerLabel('w')} mulai dulu!`;
    this.render();
  }

  playerLabel(color) {
    const p = this.players[color];
    return `${p.emoji} ${p.name}`;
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
      name: winner === 'draw' ? null : this.players[winner].name,
    };
    this.saveStats();
  }

  finishAfterMove(moving, captured, msgBase) {
    const nextTurn = this.turn === 'w' ? 'b' : 'w';

    if (captured === 'wK' || captured === 'bK') {
      this.gameOver = { winner: this.turn, reason: 'king' };
      this.message = `👑 SKAK MAT! ${this.playerLabel(this.turn)} menang!`;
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
      this.message = `🏆 ${this.playerLabel(winner)} menang — Raja tertangkap!`;
      this.recordResult(winner, 'king');
      this.render();
      return;
    }

    const opponentInCheck = this.isInCheck(this.turn);
    this.inCheck = opponentInCheck ? this.turn : null;

    if (opponentInCheck && !this.hasAnyLegalMove(this.turn)) {
      const winner = this.turn === 'w' ? 'b' : 'w';
      this.gameOver = { winner, reason: 'checkmate' };
      this.message = `♟️ SKAK MAT! ${this.playerLabel(winner)} menang!`;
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
        this.message = `${this.playerLabel(this.turn)}: pilih kotak untuk ${PIECES[piece].name}`;
        this.render();
        return;
      }
      this.selected = null;
      this.message = this.inCheck === this.turn ? `⚠️ ${this.playerLabel(this.turn)} dalam SKAK!` : '';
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
      this.message = `${this.playerLabel(this.turn)} gerakkan ${PIECES[piece].emoji} ${PIECES[piece].name}`;
      this.render();
    }
  }

  choosePromotion(type) {
    if (!this.pendingPromotion) return;
    const { row, col, color, captured } = this.pendingPromotion;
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
    const name = last.name || (last.winner === 'w' ? 'Putih' : 'Hitam');
    const emoji = last.winner === 'w' ? '⚪' : '⚫';
    const reason =
      last.reason === 'checkmate' ? 'skak mat' : last.reason === 'king' ? 'raja tertangkap' : 'menang';
    return `🏆 Terakhir menang: ${emoji} ${name} (${reason})`;
  }

  renderCapturedStrip(side) {
    const pieces = this.captured[side];
    if (!pieces.length) return '<span class="chess-cap-empty">—</span>';
    return pieces.map((p) => `<span class="chess-cap-piece">${PIECES[p].emoji}</span>`).join('');
  }

  startWithNames(nameW, nameB) {
    this.players.w.name = (nameW || 'Putih').trim().slice(0, 12) || 'Putih';
    this.players.b.name = (nameB || 'Hitam').trim().slice(0, 12) || 'Hitam';
    this.screen = 'play';
    this.resetBoard();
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
          <p class="subtitle">Main berdua · posisi atas & bawah</p>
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

          <div class="chess-setup-card">
            <div class="chess-setup-title">👥 Mode 2 Pemain (Atas–Bawah)</div>
            <label class="chess-name-field">
              <span>⬆️ ⚫ Hitam (duduk di atas HP)</span>
              <input type="text" id="chess-name-b" maxlength="12" placeholder="Nama pemain atas" value="${escapeAttr(this.players.b.name)}" />
            </label>
            <label class="chess-name-field">
              <span>⬇️ ⚪ Putih (duduk di bawah HP)</span>
              <input type="text" id="chess-name-w" maxlength="12" placeholder="Nama pemain bawah" value="${escapeAttr(this.players.w.name)}" />
            </label>
            <p class="chess-setup-hint">HP diletakkan di tengah — Hitam atas, Putih bawah. Papan tidak diputar.</p>
          </div>

          <div class="rules-box">
            <div class="rule-item"><span>👆</span> Ketuk bidak, lalu kotak tujuan</div>
            <div class="rule-item"><span>🐣</span> <strong>Pion</strong> sampai ujung → pilih naik pangkat</div>
            <div class="rule-item"><span>⚠️</span> <strong>Skak</strong> = Raja terancam</div>
            <div class="rule-item"><span>♟️</span> <strong>Skak mat</strong> = menang</div>
          </div>
          <button class="btn btn-primary" data-action="play">Main Berdua</button>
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

    const rowsHtml = [0, 1, 2, 3, 4, 5, 6, 7]
      .map((r) => {
        const cells = [0, 1, 2, 3, 4, 5, 6, 7]
          .map((c) => {
            const piece = this.board[r][c];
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
                    ? `<span class="chess-piece-wrap h${info.height} ${info.color === 'w' ? 'white' : 'black'}">
                        <span class="chess-piece-base"></span>
                        <span class="chess-piece">${info.emoji}</span>
                      </span>`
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

    const msg = this.message || '';
    const checkText =
      this.inCheck && !this.gameOver
        ? `⚠️ SKAK! Lindungi Raja!`
        : '';

    const seatTopMsg =
      this.turn === 'b'
        ? checkText || msg || 'Giliranmu — ketuk bidak Hitam'
        : checkText && this.inCheck === 'b'
          ? checkText
          : 'Menunggu Putih...';

    const seatBottomMsg =
      this.turn === 'w'
        ? checkText || msg || 'Giliranmu — ketuk bidak Putih'
        : checkText && this.inCheck === 'w'
          ? checkText
          : 'Menunggu Hitam...';

    const promoFor = this.pendingPromotion?.color;
    const promotionOverlay = this.pendingPromotion
      ? `
      <div class="chess-overlay chess-promo-overlay">
        <div class="chess-overlay-card chess-promo-card ${promoFor === 'b' ? 'for-top' : 'for-bottom'}">
          <div class="chess-overlay-icon">✨</div>
          <h3>Pion Naik Pangkat!</h3>
          <p>${this.playerLabel(this.pendingPromotion.color)} — pilih bidak baru</p>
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

    const winnerLabel =
      this.gameOver?.winner === 'draw'
        ? 'Seri!'
        : this.gameOver
          ? `${this.playerLabel(this.gameOver.winner)} Menang!`
          : '';

    const overlay = this.gameOver
      ? `
      <div class="chess-overlay">
        <div class="chess-overlay-card chess-result-top for-top">
          <div class="chess-overlay-icon">${this.gameOver.winner === 'draw' ? '🤝' : '🏆'}</div>
          <h3>${winnerLabel}</h3>
          <p>${this.message}</p>
        </div>
        <div class="chess-overlay-card chess-result-bottom for-bottom">
          <div class="chess-overlay-icon">${this.gameOver.winner === 'draw' ? '🤝' : '🏆'}</div>
          <h3>${winnerLabel}</h3>
          <p>${this.message}</p>
          <p class="chess-overlay-sub">${this.moveCount} langkah</p>
          <button class="btn btn-primary" data-action="reset">Main Lagi</button>
          <button class="btn btn-ghost" data-action="back">Ganti Nama</button>
        </div>
      </div>
    `
      : '';

    this.container.innerHTML = `
      <div class="screen chess-play-screen chess-seat-mode">
        <div class="chess-seat chess-seat-top ${this.turn === 'b' ? 'active' : ''} ${this.inCheck === 'b' ? 'in-check-seat' : ''}">
          <div class="chess-seat-inner">
            <div class="chess-seat-head">
              <span class="chess-seat-emoji">${this.players.b.emoji}</span>
              <div class="chess-seat-meta">
                <strong>${escapeHtml(this.players.b.name)}</strong>
                <small>Hitam · atas</small>
              </div>
              <span class="chess-seat-turn">${this.turn === 'b' ? 'GILIRANMU' : ''}</span>
            </div>
            <div class="chess-seat-caps">${this.renderCapturedStrip('b')}</div>
            <div class="chess-seat-msg">${escapeHtml(seatTopMsg)}</div>
          </div>
        </div>

        <div class="chess-board-wrap">
          <button class="chess-mini-exit" data-action="back" title="Menu">←</button>
          <button class="chess-mini-reset" data-action="reset" title="Reset">↺</button>
          <div class="chess-table">
            <div class="chess-board-frame">
              <div class="chess-board">${rowsHtml}</div>
            </div>
          </div>
        </div>

        <div class="chess-seat chess-seat-bottom ${this.turn === 'w' ? 'active' : ''} ${this.inCheck === 'w' ? 'in-check-seat' : ''}">
          <div class="chess-seat-inner">
            <div class="chess-seat-head">
              <span class="chess-seat-emoji">${this.players.w.emoji}</span>
              <div class="chess-seat-meta">
                <strong>${escapeHtml(this.players.w.name)}</strong>
                <small>Putih · bawah</small>
              </div>
              <span class="chess-seat-turn">${this.turn === 'w' ? 'GILIRANMU' : ''}</span>
            </div>
            <div class="chess-seat-caps">${this.renderCapturedStrip('w')}</div>
            <div class="chess-seat-msg">${escapeHtml(seatBottomMsg)}</div>
          </div>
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
        else if (el.dataset.action === 'exit') this.onExit?.();
      });
    });
  }

  bindMenu() {
    this.container.querySelectorAll('[data-action]').forEach((el) => {
      el.addEventListener('click', () => {
        if (el.dataset.action === 'play') {
          const nameW = this.container.querySelector('#chess-name-w')?.value;
          const nameB = this.container.querySelector('#chess-name-b')?.value;
          this.startWithNames(nameW, nameB);
        } else if (el.dataset.action === 'exit') this.onExit?.();
      });
    });
  }

  destroy() {
    if (this.passTimer) clearTimeout(this.passTimer);
  }
}

function cloneBoard(rows) {
  return rows.map((r) => [...r]);
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function escapeAttr(str) {
  return escapeHtml(str).replace(/'/g, '&#39;');
}
