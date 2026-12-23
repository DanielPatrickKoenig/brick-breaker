// The player-controlled paddle ("platform"). Horizontal-only movement
// along the shared 0-100 percentage coordinate system. Fully DOM-free.
export class Paddle {
  constructor({
    x = 50,
    width = 16,
    speed = 70,
    min = 0,
    max = 100,
    maxBounceAngleDeg = 75,
  } = {}) {
    this.x = x;
    this.width = width;
    this.speed = speed;
    this.min = min;
    this.max = max;
    this.maxBounceAngleDeg = maxBounceAngleDeg;
  }

  // Clamp any x value to the paddle's allowed travel range.
  clamp(x) {
    return Math.min(this.max, Math.max(this.min, x));
  }

  moveLeft(deltaTime) {
    this.x = this.clamp(this.x - this.speed * deltaTime);
    return this.x;
  }

  moveRight(deltaTime) {
    this.x = this.clamp(this.x + this.speed * deltaTime);
    return this.x;
  }

  // Used for pointer/touch drag: jump straight to a target position.
  setPosition(x) {
    this.x = this.clamp(x);
    return this.x;
  }

  getBounds() {
    return { left: this.x - this.width / 2, right: this.x + this.width / 2 };
  }

  // Classic variable-angle bounce: hitting dead center sends the ball
  // straight up; hitting near an edge angles it sharply, but always
  // upward (never back down into the paddle). `speed` is the ball's
  // current velocity magnitude, preserved by this bounce.
  computeBounceVelocity(ballX, speed) {
    const ratio = Math.min(1, Math.max(-1, (ballX - this.x) / (this.width / 2)));
    const angleRad = (ratio * this.maxBounceAngleDeg * Math.PI) / 180;
    return {
      vx: speed * Math.sin(angleRad),
      vy: -speed * Math.cos(angleRad),
    };
  }
}
