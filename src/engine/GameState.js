// Holds the mutable game data: score, lives, level, game-over flag, and
// whether the ball is currently launched (vs. stuck/served on the
// paddle). DOM-free; no rendering concerns here.
export class GameState {
  constructor() {
    this.reset();
  }

  addScore(points) {
    this.score += points;
    return this.score;
  }

  loseLife() {
    this.lives = Math.max(0, this.lives - 1);
    if (this.lives === 0) this.gameOver = true;
    return this.lives;
  }

  gainLife() {
    this.lives += 1;
    return this.lives;
  }

  nextLevel() {
    this.level += 1;
    return this.level;
  }

  launchBall() {
    this.ballLaunched = true;
  }

  // Puts the ball back in the "stuck to paddle" serve state (used after a
  // life loss or at the start of a new level) without touching score/lives.
  resetServe() {
    this.ballLaunched = false;
  }

  isBallLaunched() {
    return this.ballLaunched;
  }

  isGameOver() {
    return this.gameOver;
  }

  // Full reset for a brand new game (also used by the constructor).
  reset() {
    this.score = 0;
    this.lives = 3;
    this.level = 1;
    this.gameOver = false;
    this.ballLaunched = false;
  }
}
