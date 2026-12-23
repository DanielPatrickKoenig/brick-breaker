// The ball: position, velocity, and radius in the 0-100 percentage
// coordinate system shared by every engine class. Fully DOM-free.
export class Ball {
  constructor({ x = 50, y = 85, vx = 0, vy = 0, radius = 1.8 } = {}) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.radius = radius;
  }

  // Advance position by velocity (percent/second) over deltaTime seconds.
  move(deltaTime) {
    this.x += this.vx * deltaTime;
    this.y += this.vy * deltaTime;
  }

  setVelocity(vx, vy) {
    this.vx = vx;
    this.vy = vy;
  }

  // Wall/block bounces: flip one velocity component, keep the other.
  reflectHorizontal() {
    this.vx = -this.vx;
  }

  reflectVertical() {
    this.vy = -this.vy;
  }

  getBounds() {
    return {
      left: this.x - this.radius,
      right: this.x + this.radius,
      top: this.y - this.radius,
      bottom: this.y + this.radius,
    };
  }

  // Used while the ball is "served"/stuck to the paddle before launch.
  attachTo(x, y) {
    this.x = x;
    this.y = y;
  }
}
