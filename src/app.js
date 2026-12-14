export class App {
  constructor(container) {
    this.container = container;
    this.currentGame = null;
    this.showHub();
  }


  showHub() {
    if (this.currentGame?.destroy) this.currentGame.destroy();
    this.currentGame = null;

    const games = [
      { id: 'maze', icon: '🌀', title: 'Maze Quest', desc: '50 level labirin', cls: 'maze' },
      { id: 'spot', icon: '🔍', title: 'Cari Beda', desc: 'Temukan perbedaan', cls: 'spot' },
      { id: 'flip', icon: '🃏', title: 'Flip Match', desc: 'Cocokkan gambar', cls: 'flip' },
      { id: 'chess', icon: '♟️', title: 'Catur Anak', desc: '2P atas–bawah · naik pangkat', cls: 'chess', mp: '2' },
      { id: 'ball', icon: '⚽', title: 'Tebak Bola', desc: '50 level', cls: 'ball' },
      { id: 'balloon', icon: '🎈', title: 'Pop Balon', desc: 'Pop warna target', cls: 'balloon' },
      { id: 'count', icon: '🔢', title: 'Hitung Benda', desc: 'Hitung emoji', cls: 'count' },
      { id: 'star', icon: '⭐', title: 'Tangkap Bintang', desc: 'Tangkap bintang', cls: 'star' },
      { id: 'whack', icon: '🐹', title: 'Asah Reflek', desc: 'Ketuk hewan cepat', cls: 'whack' },
      { id: 'order', icon: '📊', title: 'Urut Angka', desc: '1, 2, 3...', cls: 'order' },
      { id: 'snl', icon: '🐍', title: 'Ular Tangga', desc: 'Kotak 1–100', cls: 'snl', mp: '2-4' },
      { id: 'race', icon: '🏎️', title: 'Balapan Mobil', desc: 'Balapan 800m', cls: 'race', mp: '2' },
      { id: 'catch', icon: '🧺', title: 'Tangkap Benda', desc: 'Adu skor 60 detik', cls: 'catch', mp: '2' },
      { id: 'puzzle', icon: '🧩', title: 'Puzzle Balapan', desc: 'Siapa selesai dulu', cls: 'puzzle', mp: '2' },
      { id: 'simon', icon: '🎵', title: 'Simon Says', desc: 'Ikut pola warna', cls: 'simon', mp: '2-4' },
      { id: 'getrich', icon: '💰', title: 'Kaya Raya', desc: 'Monopoli Get Rich', cls: 'getrich', mp: '2-4' },
      { id: 'trace', icon: '✏️', title: 'Ngegarisin', desc: 'Ikuti garis putus', cls: 'trace' },
      { id: 'squid', icon: '🌸', title: 'Mugunghwa', desc: 'Lampu merah/hijau', cls: 'squid', mp: '2-4' },
    ];

    this.container.innerHTML = `
      <div class="screen hub-screen">
        <div class="menu-bg"></div>
        <div class="hub-content">
          <div class="hub-logo">🎮</div>
          <h1>Game Anak</h1>
          <p class="subtitle">Ketuk game untuk main · ${games.length} permainan</p>
          <p class="hub-mp-note">Badge <strong>2P</strong> = bisa main berdua di 1 HP</p>
          <p class="pwa-hint" id="pwa-hint">📲 Bisa di-install ke layar HP</p>
          <div class="game-cards">
            ${games
              .map(
                (g) => `
              <button class="game-card game-card-${g.cls}" data-game="${g.id}">
                <div class="game-card-row">
                  <span class="game-card-icon">${g.icon}</span>
                  <div class="game-card-text">
                    <span class="game-card-title">${g.title}</span>
                    <span class="game-card-desc">${g.desc}</span>
                  </div>
                  ${g.mp ? `<span class="mp-badge">${g.mp}P</span>` : ''}
                </div>
              </button>
            `
              )
              .join('')}
          </div>
        </div>
      </div>
    `;

    this.container.querySelectorAll('[data-game]').forEach((btn) => {
      btn.addEventListener('click', () => this.launchGame(btn.dataset.game));
    });

    const hint = this.container.querySelector('#pwa-hint');
    if (hint && (window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone)) {
      hint.classList.add('is-hidden');
    }
  }

  async launchGame(name) {
    if (this.currentGame?.destroy) this.currentGame.destroy();
    this.currentGame = null;
    this.container.innerHTML = '<div class="screen loading-screen"><div class="loading-spinner">🎮</div></div>';
    const token = Symbol('launch');
    this._launchToken = token;

    const assign = (game) => {
      if (this._launchToken !== token) {
        game.destroy?.();
        return;
      }
      this.currentGame = game;
    };

    if (name === 'maze') {
      const { MazeGame } = await import('./maze-game.js');
      assign(new MazeGame(this.container, () => this.showHub()));
    } else if (name === 'spot') {
      const { SpotDifferenceGame } = await import('./spot-difference.js');
      assign(new SpotDifferenceGame(this.container, () => this.showHub()));
    } else if (name === 'flip') {
      const { FlipMatchGame } = await import('./flip-match.js');
      assign(new FlipMatchGame(this.container, () => this.showHub()));
    } else if (name === 'chess') {
      const { KidsChessGame } = await import('./kids-chess.js');
      assign(new KidsChessGame(this.container, () => this.showHub()));
    } else if (name === 'ball') {
      const { BallGuessGame } = await import('./ball-guess.js');
      assign(new BallGuessGame(this.container, () => this.showHub()));
    } else if (name === 'balloon') {
      const { BalloonPopGame } = await import('./balloon-pop.js');
      assign(new BalloonPopGame(this.container, () => this.showHub()));
    } else if (name === 'count') {
      const { CountGame } = await import('./count-game.js');
      assign(new CountGame(this.container, () => this.showHub()));
    } else if (name === 'star') {
      const { StarCatchGame } = await import('./star-catch.js');
      assign(new StarCatchGame(this.container, () => this.showHub()));
    } else if (name === 'whack') {
      const { WhackGame } = await import('./whack-game.js');
      assign(new WhackGame(this.container, () => this.showHub()));
    } else if (name === 'order') {
      const { NumberOrderGame } = await import('./number-order.js');
      assign(new NumberOrderGame(this.container, () => this.showHub()));
    } else if (name === 'snl') {
      const { SnakesLaddersGame } = await import('./snakes-ladders.js');
      assign(new SnakesLaddersGame(this.container, () => this.showHub()));
    } else if (name === 'race') {
      const { CarRaceGame } = await import('./car-race.js');
      assign(new CarRaceGame(this.container, () => this.showHub()));
    } else if (name === 'catch') {
      const { CatchGame } = await import('./catch-game.js');
      assign(new CatchGame(this.container, () => this.showHub()));
    } else if (name === 'puzzle') {
      const { PuzzleRaceGame } = await import('./puzzle-race.js');
      assign(new PuzzleRaceGame(this.container, () => this.showHub()));
    } else if (name === 'simon') {
      const { SimonSaysGame } = await import('./simon-says.js');
      assign(new SimonSaysGame(this.container, () => this.showHub()));
    } else if (name === 'getrich') {
      const { GetRichGame } = await import('./get-rich.js');
      assign(new GetRichGame(this.container, () => this.showHub()));
    } else if (name === 'trace') {
      const { TraceLinesGame } = await import('./trace-lines.js');
      assign(new TraceLinesGame(this.container, () => this.showHub()));
    } else if (name === 'squid') {
      const { SquidLightGame } = await import('./squid-light.js');
      assign(new SquidLightGame(this.container, () => this.showHub()));
    }
  }
}
