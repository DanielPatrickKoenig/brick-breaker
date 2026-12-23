// A single breakable block. Plain data + minimal behavior; the grid
// geometry (where it sits on screen) is owned by BlockGrid, not here.
export class Block {
  constructor({ row, col, color, type = 'normal' }) {
    this.row = row;
    this.col = col;
    this.color = color;
    this.type = type; // 'normal' | 'chain' | 'life'
    this.alive = true;
  }

  break() {
    this.alive = false;
  }

  isChainBreaker() {
    return this.type === 'chain';
  }

  isLifeBlock() {
    return this.type === 'life';
  }
}
