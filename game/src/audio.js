// A tiny WebAudio synth: no sound files, no network, just oscillators.
// Clicks, a chime when a puzzle is solved, a low bell for the ferryman.
// Everything is guarded: a browser with no audio still plays silently.

export function createAudio() {
  let ctx = null;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    } catch {
      return null;
    }
    return ctx;
  }

  function tone(freq, dur, type, gain, when = 0) {
    const ac = ensure();
    if (!ac) return;
    try {
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      g.gain.setValueAtTime(0, ac.currentTime + when);
      g.gain.linearRampToValueAtTime(gain, ac.currentTime + when + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + when + dur);
      osc.connect(g);
      g.connect(ac.destination);
      osc.start(ac.currentTime + when);
      osc.stop(ac.currentTime + when + dur + 0.05);
    } catch {
      // Sound is garnish; a failure never breaks the game.
    }
  }

  return {
    /** A soft click for walking and picking things up. */
    click() {
      tone(660, 0.07, 'sine', 0.05);
    },
    /** Two-note chime: a puzzle is solved. */
    chime() {
      tone(523, 0.25, 'sine', 0.08);
      tone(784, 0.4, 'sine', 0.08, 0.12);
    },
    /** The ferryman's bell, low and far away. */
    bell() {
      tone(196, 1.2, 'sine', 0.1);
      tone(294, 1.0, 'sine', 0.05, 0.05);
    },
    /** The lamp waking: a rising third. */
    lamp() {
      tone(392, 0.5, 'sine', 0.08);
      tone(523, 0.6, 'sine', 0.08, 0.18);
      tone(659, 0.9, 'sine', 0.08, 0.36);
    },
  };
}
