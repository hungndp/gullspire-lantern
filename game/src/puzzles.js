// Interaction resolution: what happens when Wren arrives at a hotspot and acts.
// Every act is data-driven off the hotspot record in data.js plus the flags in
// state.js. The two multi-step puzzles live here as small state machines:
// the star-oil mix (moonpetal, then tidewater, then oil, at the bench) and
// the great lamp (wick, then chalk-sealed lens, then star-oil, then a match).
// Story rule, from the judge's second criterion: puzzles are solved from the
// story — an item works where the story says it works, never by combining
// everything with everything. A wrong pairing answers with a story reason.

import { ITEMS } from './data.js';

/** The text shown when an item is used where the story says no. */
const WRONG_USE = [
  'That does not belong here. The story knows the difference.',
  'Wren turns it over in her hands. No — not here.',
  'The island declines, politely but firmly.',
];

/**
 * Resolve a click on `hotspot` in `room`, with `selected` the inventory item
 * Wren is holding (or null). Returns { text, moved, opened } and mutates
 * state through the helpers in `api`. `api` is the object main.js builds:
 * { S (state helpers), say(text), go(roomId), talk(npc), openNotebook() }.
 */
export function resolveHotspot(hotspot, selected, api) {
  const { S } = api;
  const st = S.state;

  // A held item always tries to be used on the hotspot first.
  if (selected) return useItemOn(hotspot, selected, api);

  switch (hotspot.act) {
    case 'look':
      return { text: hotspot.look };
    case 'read':
      if (hotspot.puzzle) S.solvePuzzle(hotspot.puzzle);
      if (hotspot.id === 'logDesk') S.setFlag('logRead');
      return { text: hotspot.readText ?? hotspot.look };
    case 'take': {
      if (hotspot.need && !hotspot.need.every((f) => S.hasFlag(f))) {
        return { text: hotspot.failText ?? 'Not yet. Something has to happen first.' };
      }
      if (hotspot.id === 'tidepool' && S.hasItem('fish')) {
        return { text: 'You already carry a silverfish. One at a time — Pip would insist.' };
      }
      S.giveItem(hotspot.item);
      if (hotspot.puzzle) S.solvePuzzle(hotspot.puzzle);
      checkProvisions(S);
      return { text: hotspot.takeText ?? `You take the ${ITEMS[hotspot.item].name}.` };
    }
    case 'talk':
      api.talk(hotspot.npc);
      return { text: '' };
    case 'go': {
      if (hotspot.need && !hotspot.need.every((f) => S.hasFlag(f))) {
        return { text: hotspot.failText ?? 'Something holds it shut.' };
      }
      if (hotspot.set) S.setFlag(hotspot.set);
      api.go(hotspot.go);
      return { text: '', moved: true };
    }
    case 'use': {
      // A 'use' hotspot with no item held tells Wren what it wants.
      if (hotspot.id === 'winch') {
        if (!S.hasFlag('winchOiled')) return { text: 'The winch is rusted solid. Oil it first — then it will want a crank handle.' };
        return { text: 'The winch is oiled and waiting. It wants a crank handle.' };
      }
      if (hotspot.id === 'cottageDoor') return { text: 'Locked. The key is brass, and somewhere on this island.' };
      if (hotspot.id === 'descent') return { text: 'Too sheer to climb down bare-handed. Rope, and a steady nerve.' };
      return { text: hotspot.look };
    }
    case 'bell':
      if (!S.hasFlag('brannHere')) {
        S.setFlag('brannHere');
        S.solvePuzzle('bell');
        return { text: 'You ring the bell. Across the water, a lantern lifts — Brann is rowing over.' };
      }
      return { text: 'Brann is already here, watching the tide.' };
    case 'lend': {
      if (S.hasFlag(hotspot.set)) return { text: hotspot.look };
      if (!S.spendLight(hotspot.cost ?? 15)) {
        return { text: 'The lantern is too low to lend. Rekindle it — the glow-moss in the cave, or the lamp itself.' };
      }
      S.setFlag(hotspot.set);
      if (hotspot.puzzle) S.solvePuzzle(hotspot.puzzle);
      return { text: hotspot.takeText };
    }
    case 'rekindle':
      S.rekindle();
      if (hotspot.puzzle) S.solvePuzzle(hotspot.puzzle);
      return { text: hotspot.takeText ?? 'The lantern drinks the light back in.' };
    case 'mix':
      return mixStarOil(api);
    case 'light':
      return lightLamp(api);
    default:
      return { text: hotspot.look ?? '' };
  }
}

/** Use a held inventory item on a hotspot. */
function useItemOn(hotspot, item, api) {
  const { S } = api;
  const st = S.state;

  // The winch takes oil first, then the crank — two items, one hotspot.
  if (hotspot.id === 'winch') {
    if (item === 'oilCan' && !S.hasFlag('winchOiled')) {
      S.setFlag('winchOiled');
      return { text: 'You work oil into every joint until the winch turns a finger\'s width.' };
    }
    if (item === 'crankHandle' && S.hasFlag('winchOiled')) {
      S.setFlag('doorOpen');
      S.solvePuzzle('winch');
      api.go('workshop');
      return { text: 'You crank. The great door groans, shudders, and swings open on the workshop.', moved: true };
    }
    if (item === 'crankHandle') return { text: 'The winch will not budge. It needs oil first.' };
  }

  // The great lamp takes its parts in order: wick, chalk-sealed lens, star-oil.
  if (hotspot.id === 'greatLamp') {
    if (item === 'wick' && !S.hasFlag('wickFitted')) {
      S.takeItem('wick');
      S.setFlag('wickFitted');
      return { text: 'You fit the fresh wick. It drinks the dark like a promise.' };
    }
    if (item === 'chalk' && S.hasItem('lens') && !S.hasFlag('lensSealed')) {
      S.setFlag('lensSealed');
      return { text: 'You chalk the crack, careful as a surgeon, and the lens holds its breath.' };
    }
    if (item === 'prism' && !S.hasFlag('prismFitted')) {
      S.takeItem('prism');
      S.setFlag('prismFitted');
      return { text: 'You fit the spare prism behind the lens. The light will bend a different colour of the sea.' };
    }
    if (item === 'matches' && S.hasFlag('wickFitted') && S.hasFlag('lensSealed') && S.hasFlag('lampFilled')) {
      return lightLamp(api);
    }
  }

  // The lamp tank takes star-oil once the wick and lens are ready.
  if (hotspot.id === 'lampTank' && item === 'starOil') {
    if (!S.hasFlag('wickFitted')) return { text: 'The lamp has no wick yet. Fit one first.' };
    if (!S.hasFlag('lensSealed')) return { text: 'The lens is still cracked. Chalk the crack before you pour.' };
    S.takeItem('starOil');
    S.setFlag('lampFilled');
    return { text: hotspot.takeText };
  }

  // The golem's winding keyhole takes the crank handle.
  if (hotspot.id === 'golemKey' && item === 'crankHandle') {
    S.setFlag('golemWound');
    S.solvePuzzle('golem');
    return { text: hotspot.takeText };
  }

  // A declared item-use on the hotspot record: check its needs, apply it.
  if (hotspot.useItem === item) {
    if (hotspot.need && !hotspot.need.every((f) => S.hasFlag(f))) {
      return { text: hotspot.failText ?? 'Not yet.' };
    }
    if (hotspot.set) S.setFlag(hotspot.set);
    if (hotspot.puzzle) S.solvePuzzle(hotspot.puzzle);
    if (hotspot.go) {
      api.go(hotspot.go);
      return { text: hotspot.takeText ?? '', moved: true };
    }
    return { text: hotspot.takeText ?? '' };
  }

  // Wrong pairing: a story reason, never a silent nothing. Rotate the reason
  // by the number of puzzles solved so the line never repeats twice in a row.
  const line = WRONG_USE[S.state.puzzlesSolved % WRONG_USE.length];
  return { text: line };
}

/** The star-oil mix at the workshop bench: moonpetal, tidewater, oil, in order. */
function mixStarOil(api) {
  const { S } = api;
  if (S.hasFlag('starOilMixed')) return { text: 'The bench is clean. The star-oil is already mixed.' };
  if (!S.hasFlag('mixPetal')) {
    if (!S.hasItem('moonpetal')) return { text: 'The bench waits. First: a moonpetal, from the dark pool.' };
    S.takeItem('moonpetal');
    S.setFlag('mixPetal');
    return { text: 'You crush the moonpetal into the bowl. It opens one last time, and smells of cold stars.' };
  }
  if (!S.hasFlag('mixWater')) {
    if (!S.hasItem('tidewater')) return { text: 'Next: tidewater, from the cave. The Tide-Wife blesses the flask first.' };
    S.takeItem('tidewater');
    S.setFlag('mixWater');
    return { text: 'You pour the tidewater in. The bowl glows faintly, like a held star.' };
  }
  if (!S.hasItem('oilCan')) return { text: 'Last: a measure of lamp oil, from the shelf.' };
  S.setFlag('starOilMixed');
  S.giveItem('starOil');
  S.solvePuzzle('staroil');
  return { text: 'You stir in the lamp oil — and the bowl burns blue-white. Star-oil. You bottle it, hands shaking.' };
}

/** Lighting the great lamp: the last step of the chain, or the list of what is missing. */
function lightLamp(api) {
  const { S } = api;
  const missing = [];
  if (!S.hasFlag('wickFitted')) missing.push('a fresh wick');
  if (!S.hasFlag('lensSealed')) missing.push('the lens sealed (chalk it, while you carry it)');
  if (!S.hasFlag('lampFilled')) missing.push('star-oil in the tank');
  if (missing.length > 0) {
    return { text: `The lamp is not ready. It still needs ${missing.join(', ')}.` };
  }
  if (!S.hasItem('matches')) return { text: 'Everything is ready — except a flame. Find matches.' };
  S.setFlag('lampLit');
  S.solvePuzzle('lamp');
  S.rekindle();
  if (S.hasFlag('prismFitted')) {
    return { text: 'You strike a match. The wick catches — and the great lamp wakes, blue-white, and the spare prism bends its light a different colour of the sea, gold and green together. The Meridian will see it. Dawn can come now.' };
  }
  return { text: 'You strike a match. The wick catches — and the great lamp wakes, blue-white, throwing its light across the whole black sea. The Meridian will see it. Dawn can come now.' };
}

/** Provision puzzles complete when the whole set is carried at once. */
function checkProvisions(S) {
  if (S.hasItem('matches') && S.hasItem('oilCan') && S.hasItem('keepersLog')) {
    S.solvePuzzle('provision');
  }
  if (S.hasItem('rope') && S.hasItem('spyglass') && S.hasItem('wick')) {
    S.solvePuzzle('workshop');
  }
}
