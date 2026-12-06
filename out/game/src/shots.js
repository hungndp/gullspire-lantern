// The screenshot scenes behind ?shot=cover|play|talk|finale. Each one stages
// the real game state — a room, an inventory, flags, a dialogue or a line of
// narration — and the renderer draws exactly what a player would see there,
// so every screenshot is a real render of the game's own code, never edited
// or composited. The same seed always gives the same frame.

/**
 * Set the game to the named scene and return the screen to draw over it.
 * `api` is { S, api, dialogue } from main.js.
 */
export function stageShot(name, { S, api, dialogue }) {
  const st = S.state;
  st.titleOpen = false;
  st.notebookOpen = false;
  st.ended = null;
  st.selected = null;
  st.inventory = [];
  st.flags = {};
  st.light = 100;

  if (name === 'play') {
    // The workshop, mid-chain: crank and rope in hand, the golem waiting.
    st.room = 'workshop';
    st.player.x = 420;
    st.player.y = 480;
    st.player.face = 1;
    S.giveItem('crankHandle');
    S.giveItem('rope');
    S.giveItem('moonpetal');
    S.giveItem('oilCan');
    S.setFlag('doorOpen');
    S.setFlag('winchOiled');
    S.solvePuzzle('signpost');
    S.solvePuzzle('fish');
    S.solvePuzzle('pip');
    S.solvePuzzle('cottage');
    S.solvePuzzle('provision');
    S.solvePuzzle('log');
    S.solvePuzzle('drawer');
    S.solvePuzzle('bell');
    S.solvePuzzle('crank');
    S.solvePuzzle('winch');
    api.say('The golem ticks, wound down mid-stride. Its back has a winding keyhole — shaped for a crank handle.');
    return;
  }
  if (name === 'talk') {
    // The cottage, talking to Old Marlowe, log and oil in hand.
    st.room = 'cottage';
    st.player.x = 620;
    st.player.y = 480;
    st.player.face = -1;
    S.giveItem('matches');
    S.giveItem('oilCan');
    S.giveItem('keepersLog');
    S.setFlag('logRead');
    S.solvePuzzle('signpost');
    S.solvePuzzle('fish');
    S.solvePuzzle('pip');
    S.solvePuzzle('cottage');
    S.solvePuzzle('provision');
    dialogue.open('marlowe');
    return;
  }
  if (name === 'finale') {
    // The lamp room, the lamp lit at last, the chart in hand.
    st.room = 'lamp';
    st.player.x = 480;
    st.player.y = 480;
    st.player.face = 1;
    S.giveItem('spyglass');
    S.giveItem('starChart');
    S.setFlag('wickFitted');
    S.setFlag('lensSealed');
    S.setFlag('lampFilled');
    S.setFlag('lampLit');
    for (const id of ['signpost', 'fish', 'pip', 'cottage', 'provision', 'log', 'drawer', 'bell', 'crank', 'winch', 'golem', 'workshop', 'descent', 'moonpetal', 'tidewater', 'staroil', 'lamp']) {
      S.solvePuzzle(id);
    }
    api.say('The great lamp wakes, blue-white, throwing its light across the whole black sea. The Meridian will see it. Dawn can come now.');
    return;
  }
  // Default: the cover — the cliff path at night, Wren mid-walk, Pip watching.
  st.room = 'cliff';
  st.player.x = 560;
  st.player.y = 470;
  st.player.face = 1;
  S.giveItem('fish');
  S.giveItem('matches');
  S.solvePuzzle('signpost');
  api.say('Pip the gull: "Keh. Keh-keh." — the lamp is dark, the fish are late, and you smell of land.');
}
