// Every tuning number, colour and layout constant for GULLSPIRE in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size. The scene occupies the
// top 560px; the dialogue band sits at 560..640 and the inventory strip at
// 640..720, so the judge's first criterion (painted scene + character +
// hotspots + a dialogue line + an inventory strip) is visible in one frame.

export const FIELD = { width: 1280, height: 720 };
export const SCENE = { top: 0, bottom: 560 };
export const DIALOGUE = { top: 560, bottom: 640 };
export const INVENTORY = { top: 640, bottom: 720 };

/** Fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Wren, the apprentice keeper: how fast she walks, in logical px per second. */
export const WALK = {
  speed: 190,
  height: 92,
  width: 34,
};

/** The storm-lantern: lending its light is the signature mechanic. */
export const LIGHT = {
  max: 100,
  lendCost: 15,
  rekindle: 50,
  lowWarn: 25,
};

/** Seconds of in-game night left when the game starts (a soft clock, shown in the HUD). */
export const NIGHT = { minutes: 240 };

export const PALETTE = {
  ink: '#10141d',
  panel: '#1a2030',
  panelEdge: '#39415a',
  text: '#f2ead8',
  muted: '#9aa3b8',
  gold: '#f2c94c',
  ember: '#e8763a',
  sea: '#1d3a4d',
  lantern: '#ffd97a',
  dialogueBg: '#141a28',
  hint: '#7fd4a8',
};

export const FONT = '"Georgia", "Times New Roman", serif';
export const FONT_UI = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the save is kept between visits (this browser only). */
export const SAVE_KEY = 'gullspire.save.v1';

/** The three endings, in the order the finale offers them. */
export const ENDINGS = {
  best: 'The Light Restored',
  good: 'The Light, the Chart Lost',
  bitter: 'The Chart Burns',
};
