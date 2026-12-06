// The dialogue engine: walks the trees in dialogue-data.js, evaluates each
// option's memory condition against the flags, applies a node's effects
// (set/clear flags, give/take items) exactly once, and hands the renderer the
// current node. An NPC remembers: Pip's apology option exists only while
// pipShooed is set, Marlowe's log line only after logRead, and the Tide-Wife
// blesses the flask only for a reason she accepts.

import { DIALOGUE } from './dialogue-data.js';

/** True when an option's condition holds in the current state. */
export function condHolds(cond, S) {
  if (!cond) return true;
  if (cond.flag && !S.hasFlag(cond.flag)) return false;
  if (cond.notFlag && S.hasFlag(cond.notFlag)) return false;
  if (cond.notFlags && cond.notFlags.some((f) => S.hasFlag(f))) return false;
  if (cond.has && !S.hasItem(cond.has)) return false;
  if (cond.lacks && S.hasItem(cond.lacks)) return false;
  return true;
}

/** The options of `node` that Wren can actually choose right now. */
export function visibleOptions(node, S) {
  return (node.options ?? []).filter((opt) => condHolds(opt.cond, S));
}

/**
 * Open a conversation with `npcId`. Returns the dialogue state the renderer
 * draws: { npc, node, lines, options }. Entering a node applies its effects
 * once (tracked on the node id + npc, so re-entering never double-gives).
 */
export function createDialogue(S) {
  let current = null;
  const applied = new Set();

  function enter(npcId, nodeId) {
    const npc = DIALOGUE[npcId];
    if (!npc) return null;
    const node = npc.nodes[nodeId];
    if (!node) return null;
    const key = `${npcId}:${nodeId}`;
    if (!applied.has(key)) {
      applied.add(key);
      const fx = node.effects ?? {};
      (fx.set ?? []).forEach((f) => S.setFlag(f));
      (fx.clear ?? []).forEach((f) => S.clearFlag(f));
      if (fx.give) S.giveItem(fx.give);
      if (fx.take) S.takeItem(fx.take);
      // A node may complete a puzzle of its own (Pip's key, Brann's crank).
      if (node.puzzle) S.solvePuzzle(node.puzzle);
      // The finale's three nodes end the game the moment they are entered,
      // and the ending itself completes the eighteenth puzzle.
      if (node.end) {
        S.solvePuzzle('finale');
        S.state.ended = node.end;
        S.save();
      }
    }
    current = { npcId, npc, nodeId, node };
    return current;
  }

  function open(npcId) {
    const start = DIALOGUE[npcId] ? 'greet' : null;
    return start ? enter(npcId, start) : null;
  }

  function choose(index) {
    if (!current) return null;
    const opts = visibleOptions(current.node, S);
    const opt = opts[index];
    if (!opt) return current;
    if (opt.goto === null || opt.goto === undefined) {
      current = null;
      return null;
    }
    return enter(current.npcId, opt.goto);
  }

  function close() {
    current = null;
  }

  function isOpen() {
    return current !== null;
  }

  function get() {
    return current;
  }

  return { open, enter, choose, close, isOpen, get };
}

/** Every line of dialogue in the game, for the volume ledger. */
export function countDialogueLines() {
  let lines = 0;
  for (const npc of Object.values(DIALOGUE)) {
    for (const node of Object.values(npc.nodes)) {
      lines += (node.text ?? []).length;
    }
  }
  return lines;
}
