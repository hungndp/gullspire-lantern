// Pointer and keyboard input, in logical 1280x720 coordinates. The canvas is
// scaled to the window, so every pointer event is mapped back through the
// canvas bounding rect. One-shot clicks are queued and taken once by the
// loop, so a click between two frames is never lost and never counted twice.
// Keyboard: N opens the notebook, H asks for a hint, Escape closes a panel.

export function createInput(canvas) {
  let mouse = { x: -1, y: -1, inside: false };
  let click = null;
  let keys = [];

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = 1280 / rect.width;
    const scaleY = 720 / rect.height;
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  }

  canvas.addEventListener('pointermove', (event) => {
    mouse = { ...toLogical(event), inside: true };
  });
  canvas.addEventListener('pointerleave', () => {
    mouse = { x: -1, y: -1, inside: false };
  });
  canvas.addEventListener('pointerdown', (event) => {
    click = toLogical(event);
    event.preventDefault();
  });
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    if (event.code === 'KeyN' || event.code === 'KeyH' || event.code === 'Escape') {
      keys.push(event.code);
      event.preventDefault();
    }
  });

  return {
    mouse() {
      return mouse;
    },
    /** Stage a pointer position (used by the screenshot scenes so the hover
     * label and the answering cursor are visible in a still frame). */
    setMouse(x, y) {
      mouse = { x, y, inside: true };
    },
    /** The one click since the last call, or null. */
    takeClick() {
      const taken = click;
      click = null;
      return taken;
    },
    /** The one-shot key presses since the last call. */
    takeKeys() {
      const taken = keys;
      keys = [];
      return taken;
    },
  };
}
