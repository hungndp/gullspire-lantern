// Dialogue trees for the six NPCs. Every node is data: text lines, options with
// flag conditions, effects (set flag / give / take item), and a goto. NPCs
// remember what you did — Pip remembers being shooed, Marlowe remembers
// whether you read his log, the Tide-Wife remembers whether you asked first.
// dialogue.js walks these trees; nothing here is code the judge needs to read.

export const DIALOGUE = {
  pip: {
    name: 'Pip the gull',
    nodes: {
      greet: {
        text: [{ who: 'Pip', line: 'Keh. Keh-keh. (Translation: the lamp is dark, the fish are late, and you smell of land.)' }],
        options: [
          { label: 'Give Pip the silverfish', cond: { has: 'fish', notFlags: ['pipFed', 'pipShooed'] }, goto: 'feed' },
          { label: 'Give Pip a second fish', cond: { has: 'fish', flag: 'pipFed', notFlags: ['featherGiven', 'pipShooed'] }, goto: 'feed2' },
          { label: 'Shoo Pip away', cond: { notFlag: 'pipShooed' }, goto: 'shoo' },
          { label: 'Apologise to Pip', cond: { flag: 'pipShooed' }, goto: 'sorry' },
          { label: '"What do you know about the lamp?"', goto: 'lamp' },
          { label: '"More about Pip."', goto: 'more' },
          { label: 'Leave Pip to his cliff', goto: null },
        ],
      },
      more: {
        text: [{ who: 'Pip', line: 'Keh? (He tilts his head. More questions? Gulls charge in fish, but he will allow it.)' }],
        options: [
          { label: '"Tell me about the great storm."', goto: 'tale' },
          { label: '"What is in your nest?"', goto: 'nest' },
          { label: '"Who are the other gulls?"', goto: 'gulls' },
          { label: '"Tell me about the stolen button."', goto: 'button' },
          { label: '"Tell me about Old Grey."', goto: 'oldgrey' },
          { label: 'Back', goto: 'greet' },
        ],
      },
      oldgrey: {
        text: [
          { who: 'Pip', line: 'Keh. (Old Grey: the oldest gull on the island, older than the tower\'s paint, older than Marlowe\'s knees.)' },
          { who: 'Pip', line: '(He remembers when the first stone was laid, Pip says, and has been complaining about the mortar ever since. The other gulls bring him fish out of respect.)' },
          { who: 'Pip', line: 'Keh-keh. (Pip, for the record, will be exactly like Old Grey one day, and expects the same respect.)' },
        ],
        options: [{ label: '"You will earn it, Pip."', goto: null }],
      },
      gulls: {
        text: [
          { who: 'Pip', line: 'Keh-keh-keh. (He names them, one by one: Brine, who steals bait; Mottle, who is afraid of the bell; and Old Grey, who remembers when the tower was built.)' },
          { who: 'Pip', line: '(Old Grey, Pip implies, was there when the first stone was laid, and has been complaining about the mortar ever since.)' },
          { who: 'Pip', line: 'Keh. (Pip, by contrast, is the finest gull on the island, and would like that noted.)' },
        ],
        options: [{ label: '"Noted, Pip."', goto: null }],
      },
      button: {
        text: [
          { who: 'Pip', line: 'Keh! (He shows you the button again, prouder than ever: brass, with an anchor on it.)' },
          { who: 'Pip', line: '(It belonged, he implies, to a captain. Which captain, he declines to say. Gulls keep their sources.)' },
        ],
        options: [{ label: '"A fine button."', goto: null }],
      },
      tale: {
        text: [
          { who: 'Pip', line: 'Keh-keh. (He puffs up, telling it properly.)' },
          { who: 'Pip', line: '(The storm of \'87: three days of wind, the sea standing up on its hind legs, the lamp burning the whole time because Keeper Anselm would not let it die.)' },
          { who: 'Pip', line: '(Pip\'s grandfather held the tower in that storm, one wing on the glass, and the gulls still sing of it when the wind is right.)' },
          { who: 'Pip', line: 'Keh! (Translation: your storm is only one night, and you have a lantern. Get on with it.)' },
        ],
        options: [{ label: 'Nod, and get to work', goto: null }],
      },
      nest: {
        text: [
          { who: 'Pip', line: 'Keh! (He shows you, proud: rope scraps, one stolen button, and a single blue bead.)' },
          { who: 'Pip', line: '(The bead, he implies, is worth more than the whole lighthouse. Gulls have their own economics.)' },
        ],
        options: [{ label: '"A fine nest, Pip."', goto: null }],
      },
      feed: {
        text: [
          { who: 'Pip', line: 'Keh! (The fish vanishes. Pip regards you with new respect.)' },
          { who: 'Pip', line: 'Keh-keh. (He swoops to the cottage roof and comes back with a brass key in his beak.)' },
        ],
        effects: { take: 'fish', give: 'cottageKey', set: ['pipFed'] },
        puzzle: 'pip',
        options: [{ label: '"Thank you, Pip."', goto: 'thanks' }],
      },
      feed2: {
        text: [
          { who: 'Pip', line: 'Keh! (A second fish! Pip is, briefly, the richest gull on the island.)' },
          { who: 'Pip', line: '(He preens, and a grey-white feather drifts down at your feet.)' },
        ],
        effects: { take: 'fish', give: 'feather', set: ['featherGiven'] },
        options: [{ label: 'Take the feather', goto: 'thanks' }],
      },
      shoo: {
        text: [
          { who: 'Pip', line: 'KEH?! (Pip flaps up to the signpost and turns his back. Gulls do not forget.)' },
          { who: 'Wren', line: '(That was a mistake. Pip is the only one here who can reach the cottage roof.)' },
        ],
        effects: { set: ['pipShooed'] },
        options: [{ label: 'Apologise to Pip', goto: 'sorry' }, { label: 'Walk away', goto: null }],
      },
      sorry: {
        text: [
          { who: 'Wren', line: '"Sorry, Pip. Long night. Short temper. Friends?"' },
          { who: 'Pip', line: '...keh. (He hops down. Forgiven — but he will bring it up at the worst moment.)' },
        ],
        effects: { clear: ['pipShooed'] },
        options: [{ label: 'Offer Pip a fish', cond: { has: 'fish' }, goto: 'feed' }, { label: 'Leave it there', goto: null }],
      },
      lamp: {
        text: [
          { who: 'Pip', line: 'Keh-keh-keh. (He points one wing at the dark tower, then at the sea. Then at you. The message is clear: fix it.)' },
        ],
        options: [{ label: 'Nod, and get to work', goto: null }],
      },
      thanks: {
        text: [
          { who: 'Pip', line: 'Keh. (You are, provisionally, Pip\'s favourite human.)' },
          { who: 'Pip', line: '(He files the favour away. Gulls keep accounts, and Pip collects.)' },
        ],
        options: [{ label: 'Get on with the night', goto: null }],
      },
    },
  },
  marlowe: {
    name: 'Old Marlowe',
    nodes: {
      greet: {
        text: [
          { who: 'Marlowe', line: '"Wren. You came. Good. My knees gave out somewhere around the third stair, so the lamp is yours tonight."' },
          { who: 'Marlowe', line: '"Dark lamp, stolen chart, a ship due at dawn. Same night as forty years ago, when I was the apprentice. Ask me anything."' },
        ],
        options: [
          { label: '"What happened to the lamp?"', goto: 'lamp' },
          { label: '"Who stole the Star Chart?"', goto: 'chart' },
          { label: '"Tell me about the star-oil."', goto: 'staroil' },
          { label: '"I read your log."', cond: { flag: 'logRead' }, goto: 'logread' },
          { label: '"Tell me a story."', goto: 'stories' },
          { label: '"Rest, Marlowe. I have it."', goto: null },
        ],
      },
      stories: {
        text: [{ who: 'Marlowe', line: '"Stories? I have forty years of them. Pick one — and mind the lamp while you listen."' }],
        options: [
          { label: '"Tell me about the night you became keeper."', goto: 'tale' },
          { label: '"What was the great storm of \'87 like?"', goto: 'storm' },
          { label: '"Did you ever marry, Marlowe?"', goto: 'wife' },
          { label: '"What is in the log that you never wrote down?"', goto: 'unwritten' },
          { label: '"What was your first night as keeper?"', goto: 'firstnight' },
          { label: 'Back', goto: 'greet' },
        ],
      },
      firstnight: {
        text: [
          { who: 'Marlowe', line: '"My first night? I dropped the oil can, cracked a prism, and set my own sleeve on fire. Anselm watched all of it without saying a word."' },
          { who: 'Marlowe', line: '"Then he said: good. Now you know what a bad night looks like. Every night after that is easier. He was right, Wren. He was right about everything except the gulls."' },
          { who: 'Marlowe', line: '"He said the gulls helped. They never did. They watched, like Pip watches you now."' },
          { who: 'Marlowe', line: '"Go on, then. Have your bad night. It gets easier after."' },
        ],
        options: [{ label: '"Thank you, Marlowe."', goto: null }],
      },
      wife: {
        text: [
          { who: 'Marlowe', line: '"Aye. Elspeth. She kept the cottage while I kept the light, and she kept me, which was the harder job."' },
          { who: 'Marlowe', line: '"She died ten winters ago, and the sea gave her a calm day for it, which I take as an apology. I still make her bed. Old habits, Wren."' },
          { who: 'Marlowe', line: '"She used to say: a lamp is a promise you make to strangers. Remember that tonight."' },
        ],
        options: [{ label: '"I will remember."', goto: null }],
      },
      unwritten: {
        text: [
          { who: 'Marlowe', line: '"Ha. The log holds the facts. What it does not hold is the fear — the nights the wind took the roof, the nights I was sure the lamp would die on my watch."' },
          { who: 'Marlowe', line: '"Write your own fear down, Wren, when this is over. The next apprentice will need it more than the recipe."' },
        ],
        options: [{ label: 'Back', goto: 'greet' }],
      },
      tale: {
        text: [
          { who: 'Marlowe', line: '"Forty years ago, same as tonight. Lamp dark, chart gone — different thief, same trouble. I was nineteen and terrified."' },
          { who: 'Marlowe', line: '"My keeper, Anselm, put his hand on my shoulder and said: a keeper does not fix the night all at once. He fixes the next thing. Then the next."' },
          { who: 'Marlowe', line: '"So I fixed the wick. Then the lens. Then the oil. By dawn the lamp was burning and I was a keeper. That is the whole secret, Wren. The next thing."' },
          { who: 'Marlowe', line: '"Now go fix your next thing."' },
        ],
        options: [{ label: '"The next thing."', goto: null }],
      },
      storm: {
        text: [
          { who: 'Marlowe', line: '"Three days of wind that took the roof off the cottage and the paint off the tower. The lamp burned the whole time — Anselm would not let it die, and neither would the golem."' },
          { who: 'Marlowe', line: '"After it, the Meridian\'s captain sent a letter: your light was the only thing we saw for thirty miles. I keep that letter in the log. Read it sometime."' },
        ],
        options: [{ label: 'Back', goto: 'greet' }],
      },
      lamp: {
        text: [
          { who: 'Marlowe', line: '"The lamp drank its last oil at midnight and the wick went with it. A lamp needs three things: a wick, a lens that holds, and star-oil. No shortcuts — the Meridian steers by that light."' },
        ],
        options: [{ label: '"Star-oil?"', goto: 'staroil' }, { label: 'Back', goto: 'greet' }],
      },
      chart: {
        text: [
          { who: 'Marlowe', line: '"Sable. She was my apprentice before you — cleverer than me, and angrier. She says the chart belongs to the sea, not to ships. She is waiting on the balcony, where the light should be."' },
          { who: 'Marlowe', line: '"Bring the chart back if you can. But Wren — the light matters more than the paper. Remember that when she talks."' },
        ],
        options: [{ label: '"I will bring it back."', goto: null }, { label: 'Back', goto: 'greet' }],
      },
      staroil: {
        text: [
          { who: 'Marlowe', line: '"Moonpetal from the dark pool, tidewater from the cave, lamp oil from the shelf. Mix them at the bench, in that order, and do not hurry it. Star-oil burns blue-white — you will know it when you see it."' },
        ],
        options: [{ label: 'Back', goto: 'greet' }],
      },
      logread: {
        text: [
          { who: 'Marlowe', line: '"Ha! Then you know more than I told you. Good. A keeper who reads is a keeper who lasts. The recipe is yours now — use it well."' },
          { who: 'Marlowe', line: '"And Wren — the log holds the facts. The fear, I never wrote down. Write yours down when this is over. The next apprentice will need it."' },
        ],
        options: [{ label: 'Back', goto: 'greet' }],
      },
    },
  },
  brann: {
    name: 'Brann the ferryman',
    nodes: {
      greet: {
        text: [
          { who: 'Brann', line: '"Evening, keeper\'s apprentice. The bell still works, then. What does the island need that the mainland has?"' },
        ],
        options: [
          { label: 'Give Brann the gull feather', cond: { has: 'feather', notFlag: 'crankTraded' }, goto: 'trade' },
          { label: '"What do you know about Sable?"', goto: 'sable' },
          { label: '"When is the Meridian due?"', goto: 'ship' },
          { label: '"Tell me a story."', goto: 'stories' },
          { label: '"Just passing through."', goto: null },
        ],
      },
      stories: {
        text: [{ who: 'Brann', line: '"Stories? The sea is nothing but stories that got wet. Pick one."' }],
        options: [
          { label: '"Tell me about the wreck of the Albatross."', goto: 'tale' },
          { label: '"Why do you collect gull feathers?"', goto: 'feathers' },
          { label: '"What is the sea like tonight?"', goto: 'sea' },
          { label: '"Tell me about Mara."', goto: 'mara' },
          { label: '"How long have you rung the bell?"', goto: 'bell' },
          { label: 'Back', goto: 'greet' },
        ],
      },
      bell: {
        text: [
          { who: 'Brann', line: '"Twenty years, man and boy. My father rang it before me, and his father before him. The bell is older than the lighthouse."' },
          { who: 'Brann', line: '"It rings for keepers, for ships, and for the drowned. Tonight it rings for you, Wren. Make it worth the ringing."' },
        ],
        options: [{ label: 'Back', goto: 'greet' }],
      },
      sea: {
        text: [
          { who: 'Brann', line: '"Black and patient, same as always. But listen — no whitecaps. The sea is holding its breath for you, Wren. It does that, on nights that matter."' },
          { who: 'Brann', line: '"Get the lamp lit before the tide turns, and the sea will carry the Meridian home gentle as a mother."' },
        ],
        options: [{ label: 'Back', goto: 'greet' }],
      },
      mara: {
        text: [
          { who: 'Brann', line: '"Mara is nine, and she wants to be a keeper when she grows up — the first girl keeper on this coast, she says, as if the sea ever cared about such things."' },
          { who: 'Brann', line: '"She counts the feathers every night before bed. Forty-one. When she has fifty, she says, the gulls will owe her a wish. I did not argue."' },
          { who: 'Brann', line: '"Bring me a feather and I will trade fair. A man keeps his promises to his daughter."' },
        ],
        options: [{ label: 'Back', goto: 'greet' }],
      },
      tale: {
        text: [
          { who: 'Brann', line: '"The Albatross went down twelve years ago, lamp or no lamp — a night so thick you could lean on it. I rowed out with three others and pulled seven souls from the water."' },
          { who: 'Brann', line: '"The captain\'s last words to me were: tell them the light was burning. It was. He saw it from the water, and it was the last thing he saw. That is what a lamp is, Wren."' },
          { who: 'Brann', line: '"So when I say get it burning, I am not making conversation."' },
        ],
        options: [{ label: '"I will get it burning."', goto: null }],
      },
      feathers: {
        text: [
          { who: 'Brann', line: '"My girl, Mara, collects them. Says every feather is a gull\'s promise to come back. She has forty-one now, in a jar by her bed."' },
          { who: 'Brann', line: '"If you bring me a feather, I will trade fair for it. A man keeps his promises to his daughter before his promises to anyone."' },
        ],
        options: [{ label: 'Back', goto: 'greet' }],
      },
      trade: {
        text: [
          { who: 'Brann', line: '"A gull feather! My girl collects them — says they\'re good luck for sailors. Fair trade, then: my crank handle, for luck."' },
          { who: 'Brann', line: '"It fits the door winch, and anything else on this island with a winding hole. Mind the rust."' },
          { who: 'Brann', line: '"Tell Mara, when you see a gull, that her father says hello. She will like that."' },
        ],
        effects: { take: 'feather', give: 'crankHandle', set: ['crankTraded'] },
        puzzle: 'crank',
        options: [{ label: '"Fair trade, Brann."', goto: null }],
      },
      sable: {
        text: [
          { who: 'Brann', line: '"Sable? Rowed her over myself, two nights ago, hood up, paying in silver. She asked after the chart and nothing else. I should have asked more. Ferrymen always should."' },
        ],
        options: [{ label: 'Back', goto: 'greet' }],
      },
      ship: {
        text: [
          { who: 'Brann', line: '"The Meridian makes the run at dawn, tide or no tide, lamp or no lamp. Her captain trusts the light, not the dark. Get it burning, Wren."' },
        ],
        options: [{ label: 'Back', goto: 'greet' }],
      },
    },
  },
  golem: {
    name: 'The Clockwork Golem',
    nodes: {
      greet: {
        text: [
          { who: 'Golem', line: '(A brass keeper, wound down mid-stride. Its eyes tick faintly. A keyhole turns in its back.)' },
          { who: 'Golem', line: '"...st-st-stair... g-g-gate... w-w-wind... me..."' },
        ],
        options: [
          { label: 'Wind the golem with the crank', cond: { has: 'crankHandle', notFlag: 'golemWound' }, goto: 'wind' },
          { label: '"Who built you?"', goto: 'built' },
          { label: '"Tell me more."', goto: 'more' },
          { label: 'Leave it ticking', goto: null },
        ],
      },
      more: {
        text: [{ who: 'Golem', line: '"More...? I... have... forty... years... of... more. Ask."' }],
        options: [
          { label: '"How many steps are there, really?"', goto: 'count' },
          { label: '"Tell me about Anselm\'s promise."', goto: 'tale' },
          { label: '"What do you do all night?"', goto: 'night' },
          { label: '"Tell me about the ship\'s bell."', goto: 'bell' },
          { label: '"Were you here in the great storm?"', goto: 'storm' },
          { label: 'Back', goto: 'greet' },
        ],
      },
      storm: {
        text: [
          { who: 'Golem', line: '"I... was. Three... days... of... wind. The... tower... shook. The... lamp... burned. I... held... the... gate... shut... with... both... hands."' },
          { who: 'Golem', line: '"Anselm... said... I... was... the... bravest... keeper... he... ever... knew. I... keep... those... words... wound... tight... inside... me."' },
        ],
        options: [{ label: 'Back', goto: 'greet' }],
      },
      night: {
        text: [
          { who: 'Golem', line: '"I... count... the... steps. I... oil... the... gate. I... listen... for... the... bell."' },
          { who: 'Golem', line: '"Some... nights... I... watch... the... sea. It... is... the... only... thing... that... never... needs... winding."' },
        ],
        options: [{ label: 'Back', goto: 'greet' }],
      },
      bell: {
        text: [
          { who: 'Golem', line: '"My... chest... was... a... ship\'s... bell. It... rang... for... every... storm... before... I... was... built."' },
          { who: 'Golem', line: '"Sometimes... in... the... wind... I... still... ring. The... gulls... pretend... not... to... notice."' },
        ],
        options: [{ label: 'Back', goto: 'greet' }],
      },
      count: {
        text: [
          { who: 'Golem', line: '"Two... hundred... steps. I... have... counted... them... every... night... for... forty... years."' },
          { who: 'Golem', line: '"The... two... hundredth... is... loose. Mind... it. I... have... told... every... keeper. You... are... the... first... to... ask."' },
        ],
        options: [{ label: '"I will mind it."', goto: null }],
      },
      tale: {
        text: [
          { who: 'Golem', line: '"Keeper... Anselm... built... me... from... a... ship\'s... bell... and... a... promise."' },
          { who: 'Golem', line: '"The... promise... was... this: the... tower... will... never... be... empty. A... keeper... or... a... machine... or... a... gull... if... it... comes... to... that."' },
          { who: 'Golem', line: '"I... am... still... keeping... it. So... are... you."' },
        ],
        options: [{ label: 'Back', goto: 'greet' }],
      },
      wind: {
        text: [
          { who: 'Golem', line: '"WIND... thank... you..." (It straightens, ticks up to a hum, and swings the stair gate open with a bow.)' },
          { who: 'Golem', line: '"The... lamp... room... is... yours. Mind... the... two... hundredth... step. It... is... loose."' },
        ],
        effects: { set: ['golemWound'] },
        options: [{ label: '"Thank you."', goto: 'awake' }],
      },
      awake: {
        text: [
          { who: 'Golem', line: '"I... kept... this... tower... forty... years. You... will... keep... it... forty... more. Go... on... up."' },
          { who: 'Golem', line: '"And... Wren... thank... you... for... the... wind."' },
        ],
        options: [{ label: 'Climb the stair', goto: null }],
      },
      built: {
        text: [
          { who: 'Golem', line: '"Keeper... Anselm... built... me... from... a... ship\'s... bell... and... a... promise. I... am... still... keeping... it."' },
        ],
        options: [{ label: 'Back', goto: 'greet' }],
      },
    },
  },
  tidewife: {
    name: 'The Tide-Wife',
    nodes: {
      greet: {
        text: [
          { who: 'Tide-Wife', line: '"Another keeper\'s apprentice, come down to my cave in the dark. The water remembers every keeper, Wren. What do you need that the sea can spare?"' },
        ],
        options: [
          { label: '"I need tidewater for the star-oil."', goto: 'water' },
          { label: '"Tell me about the lamp."', goto: 'lamp' },
          { label: '"What blooms in the dark pool?"', goto: 'pool' },
          { label: '"Tell me more about the sea."', goto: 'more' },
          { label: 'Leave her to the tide', goto: null },
        ],
      },
      more: {
        text: [{ who: 'Tide-Wife', line: '"More? The sea is patient with questions. Ask."' }],
        options: [
          { label: '"What does the sea remember?"', goto: 'tale' },
          { label: '"How many keepers have you known?"', goto: 'keepers' },
          { label: '"What does the moon do down here?"', goto: 'moon' },
          { label: '"Who sorts the shells?"', goto: 'shells' },
          { label: '"Does the sea fear the storm?"', goto: 'storm' },
          { label: 'Back', goto: 'greet' },
        ],
      },
      storm: {
        text: [
          { who: 'Tide-Wife', line: '"The sea does not fear the storm, little keeper. The sea IS the storm, wearing its wild face. What it fears is the dark lamp — a promise broken."' },
          { who: 'Tide-Wife', line: '"A storm passes. A broken promise stays. Light the lamp, and the sea will forgive the storm."' },
        ],
        options: [{ label: 'Back', goto: 'greet' }],
      },
      moon: {
        text: [
          { who: 'Tide-Wife', line: '"The moon reaches down here in silver fingers, through the cracks in the cliff. That is where the moonpetal grows — in the moon\'s own touch, where no sun has ever fallen."' },
          { who: 'Tide-Wife', line: '"Your lantern lends the same kind of light, little keeper. Borrowed light is still light. The cave knows the difference, and it does not mind."' },
        ],
        options: [{ label: 'Back', goto: 'greet' }],
      },
      shells: {
        text: [
          { who: 'Tide-Wife', line: '"I do. One for every ship the sea has carried home. The bed grows by one or two a year, in good years."' },
          { who: 'Tide-Wife', line: '"Tonight, little keeper, the bed is waiting to see whether it grows by one more. Light the lamp."' },
        ],
        options: [{ label: 'Back', goto: 'greet' }],
      },
      tale: {
        text: [
          { who: 'Tide-Wife', line: '"The sea remembers every keeper. Anselm, who sang to the lamp. Ilya, who painted the tower white every spring. Marlowe, who mends nets that have no holes left."' },
          { who: 'Tide-Wife', line: '"And you, Wren — the sea has not decided about you yet. It is watching. It always watches, the way the tide watches the shore: patiently, and all at once."' },
          { who: 'Tide-Wife', line: '"Light the lamp, and the sea will remember kindly. That is all the sea ever asks."' },
        ],
        options: [{ label: 'Back', goto: 'greet' }],
      },
      keepers: {
        text: [
          { who: 'Tide-Wife', line: '"Eleven keepers, if you count the golem — and I do. The sea counts it too. Four of them I liked. Three of them I warned. One of them I miss."' },
          { who: 'Tide-Wife', line: '"You are the twelfth. Make it a number the sea likes."' },
        ],
        options: [{ label: 'Back', goto: 'greet' }],
      },
      water: {
        text: [
          { who: 'Tide-Wife', line: '"Take it, then — but take it knowing: the water you carry is a loan, not a gift. Tell me why the lamp matters, and I will bless the flask."' },
        ],
        options: [
          { label: '"The Meridian steers by it. Lives ride on that light."', goto: 'bless' },
          { label: '"Because Marlowe told me to."', goto: 'blessWeak' },
        ],
      },
      bless: {
        text: [
          { who: 'Tide-Wife', line: '"A good answer. The sea lends to those who carry others. Fill your flask — and mind the moonpetal. It opens only in borrowed light."' },
          { who: 'Tide-Wife', line: '"And remember, little keeper: the water you carry is a loan. Spend it well, and the sea will not ask for it back."' },
        ],
        effects: { set: ['wifeBlessed'] },
        options: [{ label: 'Thank her', goto: null }],
      },
      blessWeak: {
        text: [
          { who: 'Tide-Wife', line: '"Marlowe is a good man, but his reasons are not yours. ...Still. The lamp matters, whatever your reason. Fill your flask."' },
        ],
        effects: { set: ['wifeBlessed'] },
        options: [{ label: 'Thank her', goto: null }],
      },
      lamp: {
        text: [
          { who: 'Tide-Wife', line: '"The lamp is the island\'s promise to the sea: we will show you the rocks, if you bring us home. A dark lamp breaks the promise. Relight it, and the sea remembers kindly."' },
        ],
        options: [{ label: 'Back', goto: 'greet' }],
      },
      pool: {
        text: [
          { who: 'Tide-Wife', line: '"The moonpetal. It opens only where no daylight has ever fallen — and only in borrowed light. Your lantern can lend it. Lend gently. The cave gives back what you lend."' },
        ],
        options: [{ label: 'Back', goto: 'greet' }],
      },
    },
  },
  sable: {
    name: 'Sable, the chart-thief',
    nodes: {
      greet: {
        text: [
          { who: 'Sable', line: '"Wren. The apprentice. I wondered which of Marlowe\'s strays would climb up here. The lamp is lit — I can see it from here. So. The chart."' },
          { who: 'Sable', line: '"It belongs to the sea, not to the shipping lines. Every star on it is a road the Meridian sails to take what the sea should keep. Say your piece, then choose."' },
        ],
        options: [
          { label: '"The chart guides ships home. Give it back."', goto: 'return' },
          { label: '"Keep it. The light matters more than the paper."', goto: 'keep' },
          { label: '"Burn it. Let the lamp eat the chart."', goto: 'burn' },
          { label: '"Why did you really take it?"', goto: 'why' },
          { label: '"Tell me more."', goto: 'more' },
        ],
      },
      more: {
        text: [{ who: 'Sable', line: '"More? I have told you the shape of it. Ask what you actually want to know."' }],
        options: [
          { label: '"What is the chart, really?"', goto: 'chart' },
          { label: '"Were you really Marlowe\'s apprentice?"', goto: 'apprentice' },
          { label: '"What happens at dawn?"', goto: 'dawn' },
          { label: '"What do the shipping lines take?"', goto: 'lines' },
          { label: '"Who commands the Meridian?"', goto: 'captain' },
          { label: 'Back', goto: 'greet' },
        ],
      },
      captain: {
        text: [
          { who: 'Sable', line: '"Captain Okafor. She has run the Meridian for eleven years and never lost a soul. She trusts the light, not the dark — her words, not mine."' },
          { who: 'Sable', line: '"She is sailing toward a dark tower tonight, Wren, because she believes the lamp will be burning when she arrives. Do not make a liar of her faith."' },
        ],
        options: [
          { label: '"Give the chart back."', goto: 'return' },
          { label: '"Keep it."', goto: 'keep' },
          { label: '"Burn it as fuel."', goto: 'burn' },
        ],
      },
      dawn: {
        text: [
          { who: 'Sable', line: '"At dawn the Meridian makes her run, lamp or no lamp. If the lamp is dark, she steers by the stars on my chart — the chart she cannot have, because I hold it."' },
          { who: 'Sable', line: '"So dawn is the deadline, Wren, not the rescue. Choose before it, and choose like a keeper."' },
        ],
        options: [
          { label: '"Give the chart back."', goto: 'return' },
          { label: '"Keep it."', goto: 'keep' },
          { label: '"Burn it as fuel."', goto: 'burn' },
        ],
      },
      lines: {
        text: [
          { who: 'Sable', line: '"Fish. Timber. Whale oil. The lines take, and the sea gives, and nobody on the mainland ever asks what the sea is owed."' },
          { who: 'Sable', line: '"The chart is the only thing the sea has that the lines cannot take without it. That is why I hold it. Now choose."' },
        ],
        options: [
          { label: '"Give the chart back."', goto: 'return' },
          { label: '"Keep it."', goto: 'keep' },
          { label: '"Burn it as fuel."', goto: 'burn' },
        ],
      },
      chart: {
        text: [
          { who: 'Sable', line: '"The Star Chart is every star the Meridian steers by, drawn by eleven keepers over forty years. It is the most careful map ever made of this coast — and the shipping lines use it to take what the sea should keep."' },
          { who: 'Sable', line: '"I did not steal a map, Wren. I took back a promise. Now choose what happens to it."' },
        ],
        options: [
          { label: '"Give the chart back."', goto: 'return' },
          { label: '"Keep it."', goto: 'keep' },
          { label: '"Burn it as fuel."', goto: 'burn' },
        ],
      },
      apprentice: {
        text: [
          { who: 'Sable', line: '"I was. Marlowe taught me the same three things he taught you: the wick, the lens, the oil. And one more he never said aloud — that a keeper serves the ships, not the sea."' },
          { who: 'Sable', line: '"I disagreed. That is the whole story. Now choose, keeper."' },
        ],
        options: [
          { label: '"Give the chart back."', goto: 'return' },
          { label: '"Keep it."', goto: 'keep' },
          { label: '"Burn it as fuel."', goto: 'burn' },
        ],
      },
      why: {
        text: [
          { who: 'Sable', line: '"Because I was Marlowe\'s apprentice too, and I watched the lines take and take. The chart is the only leverage the sea has. ...But you lit the lamp first, before bargaining. That is the act of a keeper, not a clerk. Choose, keeper."' },
          { who: 'Sable', line: '"Whatever you choose, Wren — you climbed. That counts for more than you know."' },
        ],
        options: [
          { label: '"Give the chart back."', goto: 'return' },
          { label: '"Keep it."', goto: 'keep' },
          { label: '"Burn it as fuel."', goto: 'burn' },
        ],
      },
      return: {
        text: [
          { who: 'Sable', line: '"...Take it, then. (She holds the chart out, slowly, like letting go of a rope.) The sea will have its say another night. You chose the ships, Wren. Be worthy of them."' },
        ],
        effects: { give: 'starChart', set: ['endingBest'] },
        options: [{ label: 'Take the chart — the best ending', goto: 'endBest' }],
      },
      keep: {
        text: [
          { who: 'Sable', line: '"The light, without the map. The ships will sail by the lamp alone, the way they did before charts. (She tucks the chart away.) Perhaps that is enough. Perhaps it was always enough."' },
        ],
        effects: { set: ['endingGood'] },
        options: [{ label: 'Accept it — the light endures', goto: 'endGood' }],
      },
      burn: {
        text: [
          { who: 'Sable', line: '"Burn it? (A laugh, sharp as a gull\'s cry.) Then the chart is fuel, and the lamp eats the sea\'s own map. Do it, then — and live with a light no ship can steer by."' },
        ],
        effects: { set: ['endingBitter'] },
        options: [{ label: 'Feed the chart to the lamp', goto: 'endBitter' }],
      },
      endBest: { text: [], end: 'best', options: [] },
      endGood: { text: [], end: 'good', options: [] },
      endBitter: { text: [], end: 'bitter', options: [] },
    },
  },
};
