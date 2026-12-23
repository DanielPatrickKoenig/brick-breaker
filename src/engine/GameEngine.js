import { Ball } from './Ball.js';
import { Paddle } from './Paddle.js';
import { BlockGrid } from './BlockGrid.js';
import { GameState } from './GameState.js';
import { CollisionDetector } from './CollisionDetector.js';
import { InputHandler } from './InputHandler.js';
import { POINTS } from './Scoring.js';

// Top-level orchestrator. Composes Ball/Paddle/BlockGrid/GameState/
// CollisionDetector/InputHandler. Fully DOM-free: index.html only ever
// calls these methods with primitive values, and reads getSnapshot() to
// hand off to the Renderer.
export class GameEngine {
  constructor({
    paddle = {},
    blockGrid = {},
    ballRadius = 1.8,
    paddleY = 92,
    paddleHeight = 3,
    baseSpeed = 55,
    speedRampPerLevel = 0.08,
    speedRampCap = 1.6,
  } = {}) {
    this.paddle = new Paddle(paddle);
    this.ball = new Ball({ radius: ballRadius });
    this.blockGrid = new BlockGrid(blockGrid);
    this.state = new GameState();
    this.input = new InputHandler();

    this.paddleY = paddleY;
    this.paddleHeight = paddleHeight;
    this.baseSpeed = baseSpeed;
    this.speedRampPerLevel = speedRampPerLevel;
    this.speedRampCap = speedRampCap;
    this.paused = false;
  }

  // Difficulty ramp: +speedRampPerLevel per level above 1, capped at
  // speedRampCap times the base speed (see plan.md's documented formula).
  currentSpeed() {
    const ramped = this.baseSpeed * (1 + this.speedRampPerLevel * (this.state.level - 1));
    return Math.min(ramped, this.baseSpeed * this.speedRampCap);
  }

  // The y position the served (unlaunched) ball rests at: just above the
  // paddle's top edge.
  servedBallY() {
    return this.paddleY - this.paddleHeight / 2 - this.ball.radius;
  }

  // While the ball is served/stuck, it tracks the paddle horizontally.
  syncServedBall() {
    if (!this.state.isBallLaunched()) {
      this.ball.attachTo(this.paddle.x, this.servedBallY());
    }
  }

  movePaddleLeft(deltaTime) {
    if (this.state.isGameOver()) return;
    this.paddle.moveLeft(deltaTime);
    this.syncServedBall();
  }

  movePaddleRight(deltaTime) {
    if (this.state.isGameOver()) return;
    this.paddle.moveRight(deltaTime);
    this.syncServedBall();
  }

  setPaddlePosition(percent) {
    if (this.state.isGameOver()) return;
    this.paddle.setPosition(percent);
    this.syncServedBall();
  }

  // Launches the served ball straight up (or angled, if the paddle is
  // mid-move relative to its own center at the instant of launch — in
  // practice this is always dead-center since the ball tracks the
  // paddle's x while served).
  launchBall() {
    if (this.state.isGameOver() || this.state.isBallLaunched()) return;
    const { vx, vy } = this.paddle.computeBounceVelocity(this.ball.x, this.currentSpeed());
    this.ball.setVelocity(vx, vy);
    this.state.launchBall();
  }

  // Re-centers the paddle and re-serves the ball (used after a life loss
  // and at the start of every new level). Does NOT touch score/lives/level.
  resetBallAndPaddle() {
    this.paddle.setPosition(50);
    this.ball.setVelocity(0, 0);
    this.ball.attachTo(this.paddle.x, this.servedBallY());
    this.state.resetServe();
  }

  // Resolves everything that happens when `block` is broken by a direct
  // ball hit: delegates the break (and any chain-clear cascade) to
  // BlockGrid, then scores every broken block. Only the directly-hit
  // block's own special effect (+life) is applied; cascade-cleared blocks
  // always score as normal blocks (see plan.md's documented rationale).
  handleBlockBreak(directHitBlock) {
    const broken = this.blockGrid.breakBlock(directHitBlock);
    broken.forEach((block) => {
      if (block === directHitBlock) {
        if (block.isLifeBlock()) {
          this.state.addScore(POINTS.life);
          this.state.gainLife();
        } else if (block.isChainBreaker()) {
          this.state.addScore(POINTS.chain);
        } else {
          this.state.addScore(POINTS.normal);
        }
      } else {
        this.state.addScore(POINTS.normal);
      }
    });
    return broken;
  }

  // Advance the whole game by `deltaTime` seconds: move the paddle per
  // held input, advance the ball (if launched), resolve wall/paddle/block
  // collisions, and check for life-loss / level-cleared transitions.
  update(deltaTime) {
    if (this.state.isGameOver() || this.paused) return this.getSnapshot();

    const direction = this.input.getDirection();
    if (direction < 0) this.movePaddleLeft(deltaTime);
    if (direction > 0) this.movePaddleRight(deltaTime);

    if (!this.state.isBallLaunched()) {
      return this.getSnapshot();
    }

    this.ball.move(deltaTime);

    // Walls: flip the relevant velocity component and clamp back in bounds.
    let bounds = this.ball.getBounds();
    if (CollisionDetector.hitsLeftWall(bounds) && this.ball.vx < 0) {
      this.ball.reflectHorizontal();
      this.ball.x = this.ball.radius;
    } else if (CollisionDetector.hitsRightWall(bounds) && this.ball.vx > 0) {
      this.ball.reflectHorizontal();
      this.ball.x = 100 - this.ball.radius;
    }
    bounds = this.ball.getBounds();
    if (CollisionDetector.hitsTopWall(bounds) && this.ball.vy < 0) {
      this.ball.reflectVertical();
      this.ball.y = this.ball.radius;
    }

    // Paddle: variable bounce angle by hit position.
    const paddleTop = this.paddleY - this.paddleHeight / 2;
    if (CollisionDetector.checkPaddleHit(this.ball, this.paddle, paddleTop, this.paddleHeight)) {
      const { vx, vy } = this.paddle.computeBounceVelocity(this.ball.x, this.currentSpeed());
      this.ball.setVelocity(vx, vy);
      this.ball.y = paddleTop - this.ball.radius;
    }

    // Blocks: resolve at most one collision per frame (standard practice).
    const hitBlock = this.blockGrid
      .getAliveBlocks()
      .find((block) => CollisionDetector.checkBlockHit(this.ball, this.blockGrid.getBlockBounds(block)));
    if (hitBlock) {
      const axis = CollisionDetector.resolveBlockAxis(this.ball.getBounds(), this.blockGrid.getBlockBounds(hitBlock));
      if (axis === 'horizontal') this.ball.reflectHorizontal();
      else this.ball.reflectVertical();
      this.handleBlockBreak(hitBlock);
    }

    // Ball fell past the paddle, off the bottom of the playfield: lose a
    // life but keep the (now partially-broken) block layout intact.
    if (this.ball.y - this.ball.radius > 100) {
      this.state.loseLife();
      if (!this.state.isGameOver()) {
        this.resetBallAndPaddle();
      }
    } else if (this.blockGrid.isCleared()) {
      // Every block broken: advance to a new, harder, freshly-generated level.
      this.state.nextLevel();
      this.blockGrid.generate();
      this.resetBallAndPaddle();
    }

    return this.getSnapshot();
  }

  pause() {
    this.paused = true;
  }

  resume() {
    this.paused = false;
  }

  // Read-model for the Renderer: plain data, no class instances required.
  getSnapshot() {
    return {
      score: this.state.score,
      lives: this.state.lives,
      level: this.state.level,
      gameOver: this.state.isGameOver(),
      ballLaunched: this.state.isBallLaunched(),
      ball: { x: this.ball.x, y: this.ball.y, radius: this.ball.radius },
      paddle: { x: this.paddle.x, width: this.paddle.width, y: this.paddleY, height: this.paddleHeight },
      blocks: this.blockGrid.blocks.map((block) => {
        const b = this.blockGrid.getBlockBounds(block);
        return {
          row: block.row,
          col: block.col,
          color: block.color,
          type: block.type,
          alive: block.alive,
          left: b.left,
          top: b.top,
          width: b.width,
          height: b.height,
        };
      }),
    };
  }

  // Full reset for a brand new game: level 1, 3 lives, 0 score, a fresh grid.
  restart() {
    this.state.reset();
    this.blockGrid.generate();
    this.resetBallAndPaddle();
  }

  start() {
    this.restart();
  }
}
