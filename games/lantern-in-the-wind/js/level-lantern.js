/* Level content: The Lantern in the Wind.
 * Pure data + pure functions. No DOM access. Image coordinates refer to the
 * 1264x848 plates in assets/. */
window.LM = window.LM || {};

LM.levels = LM.levels || {};

/* The decisive test (relighting in still air, which yields 'gate-closed-effect') is offered only once the
 * player holds the other key discoveries: the drift towards the lantern and the open gate. Shutting the
 * gate (the required action) is implied by still air in the Present. */
function lanternReadyToRelight(has) {
  return !!has && has('directional-leaves') && has('gate-open');
}

LM.levels['lantern-in-the-wind'] = {
  id: 'lantern-in-the-wind',
  title: 'The Lantern in the Wind',
  prompt: 'Why does the shrine lantern keep going out, even though the night is calm?',

  periods: [
    { id: 'past', label: 'Past', arrive: 'You step back to an evening long ago.' },
    { id: 'present', label: 'Present', arrive: 'You return to tonight.' }
  ],
  startPeriod: 'present',
  // lanternTended: the player relit the lantern in still air; it stays lit from then on.
  initialFacts: { sideGateSecured: false, lanternTended: false },

  plates: {
    past: 'assets/past.jpg?v=2',
    pastClosed: 'assets/past-gate-closed.jpg?v=2', // baked offline: closed gate blended into the Past plate
    presentOpen: 'assets/present-gate-ajar.jpg?v=2',
    presentClosed: 'assets/present-gate-closed.jpg?v=2',
    // Not plates: tree sway layers cut offline from each plate (foliagecut.py), used by effects.js.
    // The canopies themselves are embedded in js/tree-canopies.js (pixel access on file://).
    treeFillPresentOpen: 'assets/tree-present-open-fill.png?v=4',
    treeFillPresentClosed: 'assets/tree-present-closed-fill.png?v=4',
    treeFillPast: 'assets/tree-past-open-fill.png?v=4',
    treeFillPastClosed: 'assets/tree-past-closed-fill.png?v=4',
    mist: 'assets/mist.png?v=2' // tileable ground-mist texture (effects.js)
  },
  transient: { lantern: 'out', intro: 'done' }, // resets on every time switch

  closeups: {
    latch: {
      title: 'The old latch',
      image: 'assets/latch-closeup.jpg?v=2',
      alt: 'Close-up of a worn wooden gate latch resting just short of its catch.',
      content: function (s) {
        if (s.facts.sideGateSecured) return { body: 'The latch sits fully home in its catch. The gate will stay shut.' };
        return {
          body: 'The wooden bar rests on the lip of its catch, not inside it. A light push of air would swing the gate open again.',
          actions: [{ id: 'secure-side-gate', label: 'Close the gate and seat the latch' }]
        };
      }
    }
  },

  papers: LM.paperSet('../../assets/paper/'),   // shared paper art

  view: {
    imageSize: [1264, 848],
    crop: [95, 35, 1070, 770], // x, y, w, h: the diorama base
    maxZoom: 2.5,
    // Default look per period, tuned by the owner in the #debug panel (-100..100, 0 = unchanged).
    tune: {
      past:    { brightness: 10, contrast: 10, shadows: 15, highlights: 15, fade: 5, saturation: 35, temperature: 35, tint: -1, sepia: -30 },
      present: { brightness: 20, contrast: 5, highlights: 15, fade: 5, saturation: 25, temperature: 40, tint: 3, sepia: -50, moonlight: -10 }
    },
    // No depth-of-field blur (owner's choice). The engine still supports `tiltShift` / `focus` if wanted later.
    // Cool moonlit shadows; a warm pool around the lantern only while it burns.
    grade: function (st) {
      var lit = st.view && st.view.lanternUsable && (st.lantern === 'lit' || st.view.lanternSteady);
      return {
        cool: { color: 'rgb(196,206,232)', strength: 0.22 },
        warm: { at: [742, 494], r: 260, color: 'rgb(255,168,88)', strength: lit ? 0.4 : 0 }
      };
    },
    vignette: { strength: 0.55, inner: 0.5 },
    grain: { strength: 0.07 }
  },

  anchors: {
    lanternFlame: [742, 494],
    // Light box openings (image coords): left face and right face of the lantern.
    lanternWindows: [
      // Mirror images of each other: 17px wide, 16px tall, tilted by 5px.
      [[724, 485], [741, 490], [741, 506], [724, 501]], // left face
      [[745, 490], [762, 485], [762, 501], [745, 506]]  // right face
    ],
    // Stone roof above the light box; the halo is kept off it so the roof stays in shadow.
    lanternRoof: [[694, 486], [700, 470], [722, 452], [745, 438], [772, 450], [794, 468], [800, 488],
                  [762, 487], [743, 492], [724, 487]],
    lanternBase: [748, 590],
    petalSource: [1000, 280, 150, 90], // x, y, w, h of the sakura canopy
    gustFrom: [930, 430],
    gustTo: [760, 520]
  },

  /* Objects are listed in hit-test priority order (small/front first). */
  objects: [
    { id: 'stone-lantern', name: 'Stone lantern', periods: ['present', 'past'],
      busy: function (s) { return s.intro === 'playing'; }, // not tappable during the opening flicker
      // Once the gate is shut the lantern can be relit for good: a new thing to try, so mark it again.
      settled: function (v) { return v.lanternSteady; }, // relit for good: the objective is done
      seenVariant: function (v, has) {
        return v.period === 'present' && !v.airflow && !v.lanternSteady && lanternReadyToRelight(has) ? 'still-air' : '';
      },
      dot: [750, 560], // on the pillar, away from the light box so it is not mistaken for a flame
      shape: [[700, 445], [745, 418], [800, 450], [790, 505], [797, 600], [750, 624], [700, 602], [706, 505]] },
    { id: 'delivery-crates', name: 'Delivery crates', periods: ['past'],
      when: function (v) { return v.gateOpen; }, // hidden behind the gate once it is shut
      dot: [890, 380],
      shape: [[860, 332], [905, 322], [922, 385], [920, 442], [868, 448], [860, 390]] },
    { id: 'nearby-leaves', name: 'Petals and leaves', periods: ['present', 'past'],
      dot: [865, 545],
      shape: [[800, 480], [905, 500], [965, 540], [905, 605], [802, 612]] },
    { id: 'notice-board', name: 'Notice board', periods: ['present', 'past'],
      dot: [527, 362],
      shape: [[486, 330], [530, 316], [566, 334], [562, 405], [540, 418], [540, 450], [520, 450], [520, 418], [490, 404]] },
    { id: 'side-gate', name: 'Side gate', periods: ['present', 'past'],
      dot: [838, 420], // on the open gate's leading edge
      // Shut, the gate panel sits further right: mark its lattice, above the bar.
      place: function (v) { return v.gateOpen ? null : { dot: [886, 362] }; },
      shape: [[808, 248], [975, 295], [968, 470], [900, 520], [812, 480]],
      // Sharp area (depth of field): the whole gate frame, roof, left post and bar end, measured on the plates.
      focusShape: [[812, 236], [995, 292], [990, 472], [905, 522], [806, 485]] },
    { id: 'bridge', name: 'Wooden bridge', periods: ['present', 'past'],
      dot: [482, 505],
      shape: [[360, 500], [450, 450], [530, 440], [606, 470], [600, 522], [440, 592], [362, 562]] },
    { id: 'pond', name: 'Pond', periods: ['present', 'past'],
      dot: [545, 595],
      shape: [[285, 450], [400, 438], [445, 470], [370, 512], [460, 540], [600, 556], [645, 620], [572, 655], [468, 642], [420, 602], [300, 528]] },
    { id: 'flowering-tree', name: 'Flowering tree', periods: ['present', 'past'],
      dot: [1010, 265],
      shape: [[900, 188], [1095, 200], [1095, 335], [995, 412], [930, 362]] },
    { id: 'shrine', name: 'Shrine', periods: ['present', 'past'],
      dot: [540, 205],
      shape: [[410, 150], [540, 42], [672, 165], [640, 282], [560, 318], [445, 282]] }
  ],

  /* Clues: `observation` is literal; interpretation is the player's job. */
  /* Cards: `summary` is the short front line, `text` the full back, `image` the vignette. */
  cardBack: 'assets/cards/back.jpg',
  clues: {
    'lantern-gutters': { title: 'A guttering flame', modality: 'visual',
      image: 'assets/cards/lantern-gutters.jpg', summary: 'It dies soon after lighting.',
      text: 'The lantern is intact, yet its flame shudders and goes out within moments of being lit.' },
    'directional-leaves': { title: 'Drifting leaves', modality: 'environmental',
      image: 'assets/cards/directional-leaves.jpg', summary: 'Petals all drift one way.',
      text: 'Sakura petals and leaves beside the lantern travel one way: from the side gate towards the lantern.' },
    'still-pond': { title: 'A still pond', modality: 'environmental',
      image: 'assets/cards/still-pond.jpg', summary: 'The water lies almost flat.',
      text: 'The pond surface is almost flat. The tree and the far side of the garden barely move.' },
    'caretaker-note': { title: "Caretaker's note", modality: 'text',
      image: 'assets/cards/caretaker-note.jpg', summary: 'Haru relit it four times.',
      text: 'Haru relit the lantern four times. The wick is new and the oil is full. The garden felt unusually still.' },
    'gate-open': { title: 'An open gate', modality: 'visual',
      image: 'assets/cards/gate-open.jpg', summary: 'The side gate stood open.',
      text: 'The side gate on the far fence had been left standing open. A narrow passage lies beyond it.' },
    'maintenance-entry': { title: 'Garden logbook', modality: 'text',
      image: 'assets/cards/maintenance-entry.jpg', summary: 'A note on the old latch.',
      text: 'The side gate was left open for deliveries. The old latch only holds when pressed fully home.' },
    'gate-closed-effect': { title: 'A steady flame', modality: 'interactive',
      image: 'assets/cards/gate-closed-effect.jpg', summary: 'Gate shut, the flame holds.',
      text: 'With the side gate latched, the leaves lie still and the relit lantern keeps burning.' }
  },

  hints: [
    'Something near the lantern is moving, even though the garden seems still.',
    'Compare the leaves beside the lantern with the pond and the trees farther away.',
    'Look for something that could guide a small current of air towards the lantern.',
    'The gate has been open a long time. Visit the Past, shut it properly, then relight the lantern in the Present.'
  ],

  resolution: {
    unlock: {
      requiredClues: ['directional-leaves', 'gate-open', 'gate-closed-effect'],
      // No required action: 'gate-closed-effect' can only be found after securing the gate.
      requiredActions: []
    },
    question: 'What caused the lantern to keep going out?',
    causes: [
      { id: 'oil-ran-out', label: 'Out of oil', summary: 'The oil cup ran dry.',
        image: 'assets/cards/oil-ran-out.jpg',
        feedback: "The caretaker's note says the oil is full." },
      { id: 'damp-wick', label: 'A damp wick', summary: 'The wick was wet or worn.',
        image: 'assets/cards/damp-wick.jpg',
        feedback: 'The wick is new, and the same lantern burns steadily now.' },
      { id: 'pond-chill', label: 'Chill off the pond', summary: 'Cold air rose off the water.',
        image: 'assets/cards/pond-chill.jpg',
        feedback: 'The pond is calm, and the leaves drift from the other side of the garden.' },
      { id: 'airflow-channelled-by-gate', label: 'Draft from the gate', summary: 'Air ran through the open gate.',
        image: 'assets/cards/airflow-channelled-by-gate.jpg' }
    ],
    correctCause: 'airflow-channelled-by-gate',
    maxEvidence: 3,
    acceptableEvidenceSets: [
      ['directional-leaves', 'gate-closed-effect'],
      ['gate-open', 'gate-closed-effect'],
      ['directional-leaves', 'gate-open']
    ],
    evidenceFeedback: 'The cause is right, but pick clues that show air moving from the gate, or what changed once it was shut.',
    hintAfterWrong: 2,
    epilogue: 'Tonight the lantern burns steadily for the remembrance.',
    explanation: 'The side passage had been left open for deliveries, and the old latch never caught. The open gate funnelled a gentle breeze straight at the lantern, while the rest of the garden stayed calm. Once the gate was shut and latched, the air settled and the flame held.'
  },

  /* Called after loading a save: bring older saves up to date. */
  migrate: function (facts, clues) {
    if (clues.indexOf('gate-closed-effect') >= 0 && facts.sideGateSecured) facts.lanternTended = true;
  },

  /* Derived world view: everything visible follows from period + facts. */
  derive: function (period, facts) {
    var gateOpen = !facts.sideGateSecured;
    return {
      period: period,
      gateOpen: gateOpen,
      airflow: gateOpen,
      plate: period === 'past' ? (gateOpen ? 'past' : 'pastClosed') : (gateOpen ? 'presentOpen' : 'presentClosed'),
      lanternUsable: period === 'present',
      lanternSteady: period === 'present' && !gateOpen && !!facts.lanternTended
    };
  },

  /* Inspection content. ctx = { view, facts, lantern }. Returns
   * { title, body, doc?, clues[], actions[] }. */
  inspect: function (objectId, ctx) {
    var v = ctx.view, past = v.period === 'past';
    switch (objectId) {
      case 'stone-lantern':
        if (past) return { title: 'Stone lantern',
          body: 'The same lantern, its stone sharper and less mossy. Nobody has lit it yet tonight.' };
        if (v.lanternSteady) return { title: 'Stone lantern',
          body: 'The flame stands tall and steady behind the paper. Nothing stirs around it now.' };
        if (ctx.lantern === 'lit') return { title: 'Stone lantern',
          body: v.airflow ? 'The flame leans hard to one side and shudders.' : 'The flame stands tall and steady.' };
        if (!v.airflow && !lanternReadyToRelight(ctx.hasClue)) return { title: 'Stone lantern',
          body: 'The lantern is dark, and the air around it is still now. Before lighting it again, it would help to understand what kept putting it out. Look at what moves around it, and where that comes from.' };
        return {
          title: 'Stone lantern',
          body: v.airflow
            ? 'The stone is whole and the oil cup is full, but the flame is out again. Every time it is lit it trembles and dies.'
            : 'The lantern is dark but ready. The air around it feels still.',
          clues: v.airflow ? ['lantern-gutters'] : [],
          actions: [{ id: 'relight-lantern', label: 'Relight the lantern' }]
        };

      case 'nearby-leaves':
        if (v.airflow) return { title: 'Leaves by the lantern',
          body: 'Pink petals from the flowering tree slip through the gap by the gate and skitter across the stones, all the same way: towards the lantern.',
          clues: ['directional-leaves'] };
        // Still air now, but the earlier drift left a trace, so the clue stays findable.
        return { title: 'Leaves by the lantern',
          body: 'Petals now fall straight down by the fence. But older leaves and petals lie heaped against the lantern base, all swept from the direction of the side gate.',
          clues: ['directional-leaves'] };

      case 'pond':
        return { title: 'Pond', body: past
          ? 'Lily pads rest on calm water.'
          : 'Only a few slow rings spread from a koi below. The water is otherwise flat, and the far trees hardly stir.',
          clues: past ? [] : ['still-pond'] };

      case 'notice-board':
        if (past) return { title: 'The garden logbook, hung on the board', doc: { style: 'logbook', label: 'Garden logbook', pages: [
          { title: 'Garden log — spring', lines: [
            '1st day. Swept the paths. Moss thick on the north wall.',
            'Lantern wick trimmed, oil topped up.'] },
          { title: '2nd day', lines: [
            'Pruned the cherry by the fence. Koi fed at dusk.',
            'Quiet night. Not a breath of wind.'] },
          { title: '3rd day', lines: [
            'Rice and lamp oil came in through the side passage.',
            'Gate left open for the carriers.'] },
          { title: '4th day', lines: [
            'More crates expected. Leave the side gate open.',
            'Mind: the old latch only catches when pressed fully home. Half-seated, the gate drifts open again.'] }
        ] }, clues: ['maintenance-entry'] };
        return { title: 'A note pinned to the board', doc: { style: 'note', lines: [
          'To whoever passes by,',
          'I have lit the stone lantern four times since dusk, and four times it has gone out. The wick is new and the oil is full.',
          'Strange. The garden is so still tonight I can hear the koi turning in the pond.',
          'Please see that it is burning before the remembrance.',
          '— Haru, caretaker'
        ] }, clues: ['caretaker-note'] };

      case 'side-gate':
        if (past) {
          if (!v.gateOpen) return { title: 'Side gate',
            body: 'The gate is shut now. Until you closed it, it stood wide open for the carriers. The latch sits fully seated in its catch.',
            clues: ['gate-open'] };
          return { title: 'Side gate',
            body: 'The gate is swung wide for the delivery carriers. Cool air slips through the passage beyond. The wooden latch hangs loose.',
            clues: ['gate-open'],
            actions: [{ id: 'open-latch', label: 'Look at the latch', closeup: 'latch' }] };
        }
        if (v.gateOpen) return { title: 'Side gate',
          body: 'Half hidden behind the flowering tree, the side gate stands ajar. A narrow passage runs behind the wall.',
          clues: ['gate-open'] };
        return { title: 'Side gate', body: 'The gate is shut, its old latch firmly seated. It has clearly been that way for years.' };

      case 'delivery-crates':
        return { title: 'Delivery crates',
          body: 'Crates of rice and lamp oil, stacked in the passage. The carriers have propped the gate wide to bring them through. The garden log on the notice board may say more.' };

      case 'bridge':
        return { title: 'Wooden bridge', body: past ? 'Fresh planks, still pale at the edges.' : 'Worn planks, smoothed by years of footsteps.' };
      case 'flowering-tree':
        return { title: 'Flowering tree', body: past
          ? 'A young tree, only just taller than the fence.'
          : 'The blossoms hang quietly. Not a single petal stirs.' };
      case 'shrine':
        return { title: 'Shrine', body: 'Paper streamers hang from the eaves, barely stirring. Inside, a small offering waits for the ceremony.' };
    }
    return { title: objectId, body: '' };
  },

  /* Actions mutate state and may schedule follow-ups. Return null if unavailable. */
  actions: {
    'relight-lantern': function (s, v, k) {
      if (v.period !== 'present' || s.lantern === 'lit' || v.lanternSteady) return null;
      if (!v.airflow && !lanternReadyToRelight(k && k.hasClue)) return null;
      s.lantern = 'lit';
      if (!v.airflow) {
        // Still air: the result is immediate and permanent.
        s.facts.lanternTended = true;
        return { message: 'The wick catches, and the flame rises tall and steady.', clues: ['gate-closed-effect'] };
      }
      // The clue is recorded now: the player sees the flame shudder at once; it dies a moment later.
      return { message: 'You strike a match. The wick catches, but the flame shudders at once.',
        clues: ['lantern-gutters'], schedule: [{ after: 2600, action: 'lantern-check' }] };
    },
    'lantern-check': function (s, v) {
      if (s.lantern !== 'lit' || v.period !== 'present' || !v.airflow) return null;
      s.lantern = 'out';
      return { message: 'The flame bends, shudders, and goes out.' };
    },
    // Opening moment: the lantern flickers alight, then dies. It stays untappable until the
    // flame has fully faded (the fade itself takes about 0.8s after 'lantern-fade').
    'intro-start': function (s, v) {
      if (v.period !== 'present' || !v.airflow) return null;
      s.intro = 'playing';
      return { schedule: [
        { after: 700, action: 'intro-light' },
        { after: 3100, action: 'lantern-fade' },
        { after: 3900, action: 'intro-done' }
      ] };
    },
    'intro-light': function (s, v) {
      if (s.intro !== 'playing') return null;
      s.lantern = 'lit';
      return {};
    },
    'lantern-fade': function (s, v) {
      if (s.lantern !== 'lit' || !v.airflow) return null;
      s.lantern = 'out';
      return {};
    },
    'intro-done': function (s) {
      if (s.intro !== 'playing') return null;
      s.intro = 'done';
      return {};
    },
    'secure-side-gate': function (s, v) {
      if (v.period !== 'past' || s.facts.sideGateSecured) return null;
      s.facts.sideGateSecured = true;
      s.lantern = 'out';
      // Shutting it means the player has seen it standing open.
      return { message: 'The gate swings shut. You press the latch fully home: clack.', record: 'secure-side-gate', clues: ['gate-open'] };
    }
  }
};
