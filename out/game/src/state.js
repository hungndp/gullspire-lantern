// The game's state: where Wren is, what she carries, what she knows, what the
// night has cost. No drawing and no browser in it except the save: the save is
// a plain JSON object in localStorage, so Continue works between visits.
// Every puzzle's done-ness is a flag; every NPC memory is a flag; the three
// endings are flags too. Nothing here allocates after createState returns.

import { ITEMS, PUZZLES } from './data.js';
import { LIGHT, SAVE_KEY } from './config.js';

export function createState() {
  const state = {
    room: 'cliff',
    player: { x: 640, y: 470, face: 1, walking: false, targetX: null, queued: null },
    flags: {},
    inventory: [],
    selected: null,
    light: LIGHT.max,
    nightMinutes: 240,
    hintsUsed: 0,
    hintTier: {},
    puzzlesSolved: 0,
    startedAt: Date.now(),
    ended: null,
    dialogue: null,
    narration: '',
    narrationUntil: 0,
    notebookOpen: false,
    titleOpen: true,
  };

  function hasFlag(flag) {
    return state.flags[flag] === true;
  }
  function setFlag(flag) {
    state.flags[flag] = true;
  }
  function clearFlag(flag) {
    delete state.flags[flag];
  }
  function hasItem(id) {
    return state.inventory.includes(id);
  }
  function giveItem(id) {
    if (!hasItem(id)) state.inventory.push(id);
  }
  function takeItem(id) {
    const at = state.inventory.indexOf(id);
    if (at >= 0) state.inventory.splice(at, 1);
    if (state.selected === id) state.selected = null;
  }
  function solvedCount() {
    return PUZZLES.filter((p) => hasFlag(`puzzle:${p.id}`)).length;
  }
  function solvePuzzle(id) {
    if (hasFlag(`puzzle:${id}`)) return false;
    setFlag(`puzzle:${id}`);
    state.puzzlesSolved = solvedCount();
    save();
    return true;
  }
  function puzzleDone(id) {
    return hasFlag(`puzzle:${id}`);
  }
  /** The first unsolved puzzle in chain order — what the notebook hints at. */
  function currentPuzzle() {
    return PUZZLES.find((p) => !puzzleDone(p.id)) ?? null;
  }
  function spendLight(amount) {
    if (state.light < amount) return false;
    state.light -= amount;
    return true;
  }
  function rekindle() {
    state.light = Math.min(LIGHT.max, state.light + LIGHT.rekindle);
  }

  function save() {
    try {
      const snap = {
        room: state.room, player: { x: state.player.x, y: state.player.y },
        flags: state.flags, inventory: state.inventory, light: state.light,
        nightMinutes: state.nightMinutes, hintsUsed: state.hintsUsed,
        hintTier: state.hintTier, puzzlesSolved: state.puzzlesSolved,
        startedAt: state.startedAt, savedAt: Date.now(),
      };
      localStorage.setItem(SAVE_KEY, JSON.stringify(snap));
    } catch {
      // A browser that refuses storage still plays; the save is a courtesy.
    }
  }
  function load() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return false;
      const snap = JSON.parse(raw);
      state.room = snap.room;
      state.player.x = snap.player.x;
      state.player.y = snap.player.y;
      state.flags = snap.flags || {};
      state.inventory = snap.inventory || [];
      state.light = snap.light ?? LIGHT.max;
      state.nightMinutes = snap.nightMinutes ?? 240;
      state.hintsUsed = snap.hintsUsed ?? 0;
      state.hintTier = snap.hintTier ?? {};
      state.puzzlesSolved = snap.puzzlesSolved ?? 0;
      state.startedAt = snap.startedAt ?? Date.now();
      state.titleOpen = false;
      return true;
    } catch {
      return false;
    }
  }
  function hasSave() {
    try {
      return localStorage.getItem(SAVE_KEY) !== null;
    } catch {
      return false;
    }
  }
  function wipe() {
    try {
      localStorage.removeItem(SAVE_KEY);
    } catch {
      // Nothing to wipe.
    }
  }

  return {
    state, hasFlag, setFlag, clearFlag, hasItem, giveItem, takeItem,
    solvedCount, solvePuzzle, puzzleDone, currentPuzzle, spendLight, rekindle,
    save, load, hasSave, wipe,
  };
}

/** The item's display name, for the inventory strip and the cursor label. */
export function itemName(id) {
  return ITEMS[id] ? ITEMS[id].name : id;
}
