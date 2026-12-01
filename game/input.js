// input.js — keyboard + mouse state, in one place, so the game logic never
// touches DOM events directly.
export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.mouseX = 640;
    this.mouseY = 360;
    this.mouseDown = false;
    this.pressed = new Set(); // keys pressed since the last consume
    this.clicked = false; // mouse click since the last consume

    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      if (!e.repeat) this.pressed.add(e.code);
      this.keys.add(e.code);
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => this.keys.clear());

    canvas.addEventListener('mousemove', (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouseX = ((e.clientX - r.left) / r.width) * canvas.width;
      this.mouseY = ((e.clientY - r.top) / r.height) * canvas.height;
    });
    canvas.addEventListener('mousedown', (e) => {
      if (e.button === 0) {
        this.mouseDown = true;
        this.clicked = true;
      }
    });
    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) this.mouseDown = false;
    });
  }

  // True while any of the given codes is held down.
  held(...codes) { return codes.some((c) => this.keys.has(c)); }

  // True once for a key pressed since the last frame's consume.
  wasPressed(code) { return this.pressed.has(code); }

  // True once for a click since the last frame's consume.
  wasClicked() { return this.clicked; }

  // The mouse aims the ship; holding the button (or Space) fires.
  get firing() { return this.mouseDown || this.keys.has('Space'); }

  consume() {
    this.pressed.clear();
    this.clicked = false;
  }
}
