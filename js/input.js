export class InputManager {
  constructor(target = window) {
    this.target = target;
    this.keys = new Set();
    this.pointer = { x: 0, y: 0, down: false };

    this._onKeyDown = this._onKeyDown.bind(this);
    this._onKeyUp = this._onKeyUp.bind(this);
    this._onPointerMove = this._onPointerMove.bind(this);
    this._onPointerDown = this._onPointerDown.bind(this);
    this._onPointerUp = this._onPointerUp.bind(this);

    this.target.addEventListener("keydown", this._onKeyDown);
    this.target.addEventListener("keyup", this._onKeyUp);
    this.target.addEventListener("pointermove", this._onPointerMove);
    this.target.addEventListener("pointerdown", this._onPointerDown);
    this.target.addEventListener("pointerup", this._onPointerUp);
  }

  _onKeyDown(event) {
    this.keys.add(event.code);
  }

  _onKeyUp(event) {
    this.keys.delete(event.code);
  }

  _onPointerMove(event) {
    this.pointer.x = event.clientX;
    this.pointer.y = event.clientY;
  }

  _onPointerDown(event) {
    this.pointer.x = event.clientX;
    this.pointer.y = event.clientY;
    this.pointer.down = true;
  }

  _onPointerUp() {
    this.pointer.down = false;
  }

  isDown(code) {
    return this.keys.has(code);
  }

  destroy() {
    this.target.removeEventListener("keydown", this._onKeyDown);
    this.target.removeEventListener("keyup", this._onKeyUp);
    this.target.removeEventListener("pointermove", this._onPointerMove);
    this.target.removeEventListener("pointerdown", this._onPointerDown);
    this.target.removeEventListener("pointerup", this._onPointerUp);
  }
}
