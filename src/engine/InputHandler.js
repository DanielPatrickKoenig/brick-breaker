// Translates raw DOM input (key codes, pointer coordinates) into primitive
// values/actions the GameEngine understands. No DOM access here at all;
// index.html passes in raw `event.code` / `event.clientX` values.
export class InputHandler {
  constructor() {
    this.leftPressed = false;
    this.rightPressed = false;
  }

  // Which logical action does a keyboard `event.code` correspond to?
  mapKeyCode(code) {
    if (code === 'ArrowLeft' || code === 'KeyA') return 'left';
    if (code === 'ArrowRight' || code === 'KeyD') return 'right';
    return null;
  }

  // Does this key code mean "launch the served ball"?
  mapLaunchKeyCode(code) {
    return code === 'Space' || code === 'ArrowUp';
  }

  pressLeft() {
    this.leftPressed = true;
  }

  releaseLeft() {
    this.leftPressed = false;
  }

  pressRight() {
    this.rightPressed = true;
  }

  releaseRight() {
    this.rightPressed = false;
  }

  // Net direction from currently-held keys/buttons: -1 left, 1 right, 0 none.
  getDirection() {
    if (this.leftPressed === this.rightPressed) return 0;
    return this.leftPressed ? -1 : 1;
  }

  // Convert a raw pointer x position and the playfield's pixel width into a
  // 0-100 percentage, clamped, for direct paddle placement while dragging.
  getPointerTargetPercent(pointerX, containerWidth) {
    if (!containerWidth) return 50;
    const percent = (pointerX / containerWidth) * 100;
    return Math.min(100, Math.max(0, percent));
  }
}
