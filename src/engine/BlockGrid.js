import { Block } from './Block.js';

// The default 8-color row-band palette (row 0 = first color, ... row 7 =
// last color). Documented design choice: one fixed color per row, rather
// than per-block randomization — see plan.md.
const DEFAULT_COLORS = [
  '#e63946', // row 0
  '#f3722c', // row 1
  '#f9c74f', // row 2
  '#90be6d', // row 3
  '#43aa8b', // row 4
  '#4d908e', // row 5
  '#577590', // row 6
  '#9d4edd', // row 7
];

// Owns the 8x12 (default) block layout for the current level: generating a
// fresh randomized grid, computing each block's on-screen bounds, and
// handling break logic including the chain-clear-above-in-column effect.
// Fully DOM-free.
export class BlockGrid {
  constructor({
    rows = 8,
    cols = 12,
    colors = DEFAULT_COLORS,
    chainBlockCount = 3,
    gridTop = 6,
    gridBottom = 42,
    gapX = 0.6,
    gapY = 0.6,
    random = Math.random,
  } = {}) {
    this.rows = rows;
    this.cols = cols;
    this.colors = colors;
    this.chainBlockCount = chainBlockCount;
    this.gridTop = gridTop;
    this.gridBottom = gridBottom;
    this.gapX = gapX;
    this.gapY = gapY;
    this.random = random;
    this.blocks = [];
  }

  // Build a fresh grid: every cell starts as a normal, row-colored block;
  // then one random cell becomes the (exactly-one-per-level) life block,
  // and `chainBlockCount` other random cells become chain-breaker blocks.
  generate() {
    this.blocks = [];
    for (let row = 0; row < this.rows; row++) {
      for (let col = 0; col < this.cols; col++) {
        this.blocks.push(new Block({ row, col, color: this.colors[row % this.colors.length] }));
      }
    }

    const total = this.rows * this.cols;
    const used = new Set();
    const pickCell = () => {
      let idx;
      do {
        idx = Math.floor(this.random() * total);
        if (idx >= total) idx = total - 1;
        if (idx < 0) idx = 0;
      } while (used.has(idx));
      used.add(idx);
      return idx;
    };

    this.blocks[pickCell()].type = 'life';
    for (let i = 0; i < this.chainBlockCount; i++) {
      this.blocks[pickCell()].type = 'chain';
    }

    return this.blocks;
  }

  // Row/col -> on-screen percentage bounds, given this grid's geometry.
  getBlockBounds(block) {
    const colWidth = 100 / this.cols;
    const rowHeight = (this.gridBottom - this.gridTop) / this.rows;
    const left = block.col * colWidth + this.gapX / 2;
    const top = this.gridTop + block.row * rowHeight + this.gapY / 2;
    const width = colWidth - this.gapX;
    const height = rowHeight - this.gapY;
    return { left, top, width, height, right: left + width, bottom: top + height };
  }

  getAliveBlocks() {
    return this.blocks.filter((block) => block.alive);
  }

  findBlockAt(row, col) {
    return this.blocks.find((block) => block.row === row && block.col === col);
  }

  // Break `block`. If it's a chain-breaker, also clears every other
  // still-alive block above it (smaller row index) in the same column, as
  // a side effect. Cascade-cleared blocks do not retrigger their own
  // special effect (documented simplicity choice — see plan.md). Returns
  // every Block broken by this call (including `block` itself), or an
  // empty array if `block` was already broken.
  breakBlock(block) {
    if (!block.alive) return [];
    block.break();
    const broken = [block];

    if (block.isChainBreaker()) {
      this.blocks.forEach((other) => {
        if (other !== block && other.alive && other.col === block.col && other.row < block.row) {
          other.break();
          broken.push(other);
        }
      });
    }

    return broken;
  }

  isCleared() {
    return this.blocks.length > 0 && this.blocks.every((block) => !block.alive);
  }
}
