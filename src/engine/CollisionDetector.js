// Pure, stateless collision math. Methods are plain functions attached to
// the class (called statically) so there is no instance state to manage.
export class CollisionDetector {
  // Do two 2D axis-aligned boxes ({left, right, top, bottom}) overlap?
  static overlaps(a, b) {
    return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
  }

  static hitsLeftWall(ballBounds) {
    return ballBounds.left <= 0;
  }

  static hitsRightWall(ballBounds, width = 100) {
    return ballBounds.right >= width;
  }

  static hitsTopWall(ballBounds) {
    return ballBounds.top <= 0;
  }

  // Only counts as a paddle hit while the ball is moving downward and
  // overlaps the paddle's rectangle (paddle treated as a thin bar of
  // `paddleHeight` at y = paddleTop).
  static checkPaddleHit(ball, paddle, paddleTop, paddleHeight) {
    if (ball.vy <= 0) return false;
    const ballBounds = ball.getBounds();
    const paddleBounds = { ...paddle.getBounds(), top: paddleTop, bottom: paddleTop + paddleHeight };
    return CollisionDetector.overlaps(ballBounds, paddleBounds);
  }

  static checkBlockHit(ball, blockBounds) {
    return CollisionDetector.overlaps(ball.getBounds(), blockBounds);
  }

  // Penetration-depth axis resolution: whichever axis (x or y) has the
  // smaller overlap between the ball and the block is the axis that was
  // "hit" and should be reflected — gives correct-looking bounces off
  // block sides vs. tops/bottoms without extra per-block bookkeeping.
  static resolveBlockAxis(ballBounds, blockBounds) {
    const overlapX = Math.min(ballBounds.right, blockBounds.right) - Math.max(ballBounds.left, blockBounds.left);
    const overlapY = Math.min(ballBounds.bottom, blockBounds.bottom) - Math.max(ballBounds.top, blockBounds.top);
    return overlapX < overlapY ? 'horizontal' : 'vertical';
  }
}
