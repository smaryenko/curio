/* Level content: The Caretaker's Lantern.
 * Pure data + pure functions. No DOM access. Player-facing text is written inline with every language
 * side by side ({ en, uk }); see engine/i18n.js. Image coordinates refer to the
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
  title: { en: "The Caretaker's Lantern", uk: 'Ліхтар доглядача' },
  story: {
    en: 'Every evening, the caretaker lights a lantern by the shrine to guide visitors home. Tonight, the pond is still and the garden is quiet. Yet each time the wick catches, the flame bends sideways and dies. What changed in the garden?',
    uk: 'Щовечора доглядач запалює біля святилища ліхтар, щоб відвідувачі знайшли дорогу додому. Сьогодні в саду тихо, на ставку ані брижинки. Та щоразу, коли займається ґніт, полум’я хилиться вбік і гасне. Що змінилося в саду?'
  },
  prompt: { en: 'Why does the shrine lantern keep going out?', uk: 'Чому ліхтар біля святилища постійно гасне?' },

  periods: [
    { id: 'past', label: { en: 'Past', uk: 'Минуле' }, arrive: { en: 'You step back to a day long ago.', uk: 'Ви повертаєтеся в один із днів в минулому.' } },
    { id: 'present', label: { en: 'Present', uk: 'Сьогодні' }, arrive: { en: 'You return to tonight.', uk: 'Ви знову опиняєтеся в сьогоденні.' } }
  ],
  startPeriod: 'present',
  // lanternTended: the player relit the lantern in still air; it stays lit from then on.
  initialFacts: { sideGateSecured: false, lanternTended: false },

  plates: {
    scenery: 'assets/scenery.webp?v=2',
    past: 'assets/past.jpg?v=2',
    pastClosed: 'assets/past-gate-closed.jpg?v=2', // baked offline: closed gate blended into the Past plate
    presentOpen: 'assets/present-gate-ajar.jpg?v=2',
    presentClosed: 'assets/present-gate-closed.jpg?v=2',
    // Not plates: tree sway layers cut offline from each plate (foliagecut.py), used by effects.js.
    // The canopies themselves are embedded in js/tree-canopies.js (pixel access on file://).
    treeFillPresentOpen: 'assets/tree-present-open-fill.png?v=4',
    treeFillPresentClosed: 'assets/tree-present-closed-fill.png?v=4',
    treeFillPast: 'assets/tree-past-open-fill.png?v=4',
    treeFillPastClosed: 'assets/tree-past-closed-fill.png?v=4'
  },
  transient: { lantern: 'out', intro: 'done' }, // resets on every time switch

  closeups: {
    latch: {
      title: { en: 'The old latch', uk: 'Старий засув' },
      image: 'assets/latch-closeup.jpg?v=2',
      alt: { en: 'Close-up of a worn wooden gate latch resting just short of its catch.', uk: 'Зблизька видно потертий дерев’яний засув хвіртки: він не доходить до скоби.' },
      content: function (s) {
        if (s.facts.sideGateSecured) return { body: { en: 'The latch sits fully home in its catch. The gate will stay shut.', uk: 'Засув надійно зайшов у скобу. Тепер хвіртка не відчиниться.' } };
        return {
          body: { en: 'The wooden bar rests on the lip of its catch, not inside it. A light push of air would swing the gate open again.', uk: 'Дерев’яний засув лише спирається на край скоби, але не заходить у неї. Навіть легкого подуву досить, щоб хвіртка знову відчинилася.' },
          actions: [{ id: 'secure-side-gate', label: { en: 'Close the gate and seat the latch', uk: 'Зачинити хвіртку й зафіксувати засув' } }]
        };
      }
    }
  },

  papers: LM.paperSet('assets/paper/'),   // local paper art

  view: {
    sceneryAnchor: 0.94,
    imageSize: [1264, 848],
    crop: [95, 35, 1070, 770], // x, y, w, h: the diorama base
    maxZoom: 2.5,
    // Default look per period, tuned by the owner in the #debug panel (-100..100, 0 = unchanged).
    tune: {
      past:    { brightness: 10, contrast: 10, shadows: 15, highlights: 15, fade: 5, saturation: 35, temperature: 35, tint: -1, sepia: -30, sharpness: 30, flame: -25, pond: 70 },
      present: { brightness: 20, contrast: 5, highlights: 15, fade: 5, saturation: 25, temperature: 40, tint: 3, sepia: -50, moonlight: -10, sharpness: 50, flame: -25, pond: 70 }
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
    { id: 'stone-lantern', name: { en: 'Stone lantern', uk: 'Кам’яний ліхтар' }, periods: ['present', 'past'],
      busy: function (s) { return s.intro === 'playing'; }, // not tappable during the opening flicker
      // Once the gate is shut the lantern can be relit for good: a new thing to try, so mark it again.
      settled: function (v) { return v.lanternSteady; }, // relit for good: the objective is done
      seenVariant: function (v, has) {
        return v.period === 'present' && !v.airflow && !v.lanternSteady && lanternReadyToRelight(has) ? 'still-air' : '';
      },
      dot: [750, 560], // on the pillar, away from the light box so it is not mistaken for a flame
      shape: [[700, 445], [745, 418], [800, 450], [790, 505], [797, 600], [750, 624], [700, 602], [706, 505]] },
    { id: 'delivery-crates', name: { en: 'Delivery crates', uk: 'Ящики з припасами' }, periods: ['past'],
      when: function (v) { return v.gateOpen; }, // hidden behind the gate once it is shut
      dot: [890, 380],
      shape: [[860, 332], [905, 322], [922, 385], [920, 442], [868, 448], [860, 390]] },
    { id: 'nearby-leaves', name: { en: 'Petals and leaves', uk: 'Пелюстки й листя' }, periods: ['present', 'past'],
      dot: [865, 545],
      shape: [[800, 480], [905, 500], [965, 540], [905, 605], [802, 612]] },
    { id: 'notice-board', name: { en: 'Notice board', uk: 'Дошка оголошень' }, periods: ['present', 'past'],
      dot: [527, 362],
      shape: [[486, 330], [530, 316], [566, 334], [562, 405], [540, 418], [540, 450], [520, 450], [520, 418], [490, 404]] },
    { id: 'side-gate', name: { en: 'Side gate', uk: 'Бічна хвіртка' }, periods: ['present', 'past'],
      dot: [838, 420], // on the open gate's leading edge
      // Shut, the gate panel sits further right: mark its lattice, above the bar.
      place: function (v) { return v.gateOpen ? null : { dot: [886, 362] }; },
      shape: [[808, 248], [975, 295], [968, 470], [900, 520], [812, 480]],
      // Sharp area (depth of field): the whole gate frame, roof, left post and bar end, measured on the plates.
      focusShape: [[812, 236], [995, 292], [990, 472], [905, 522], [806, 485]] },
    { id: 'bridge', name: { en: 'Wooden bridge', uk: 'Дерев’яний місток' }, periods: ['present', 'past'],
      dot: [482, 505],
      shape: [[360, 500], [450, 450], [530, 440], [606, 470], [600, 522], [440, 592], [362, 562]] },
    { id: 'pond', name: { en: 'Pond', uk: 'Ставок' }, periods: ['present', 'past'],
      dot: [545, 595],
      shape: [[285, 450], [400, 438], [445, 470], [370, 512], [460, 540], [600, 556], [645, 620], [572, 655], [468, 642], [420, 602], [300, 528]] },
    { id: 'flowering-tree', name: { en: 'Flowering tree', uk: 'Квітуче дерево' }, periods: ['present', 'past'],
      dot: [1010, 265],
      shape: [[900, 188], [1095, 200], [1095, 335], [995, 412], [930, 362]] },
    { id: 'shrine', name: { en: 'Shrine', uk: 'Святилище' }, periods: ['present', 'past'],
      dot: [540, 205],
      shape: [[410, 150], [540, 42], [672, 165], [640, 282], [560, 318], [445, 282]] }
  ],

  /* Clues: `observation` is literal; interpretation is the player's job. */
  /* Cards: `summary` is the short front line, `text` the full back, `image` the vignette. */
  cardBack: 'assets/cards/back.jpg',
  clues: {
    'lantern-gutters': { title: { en: 'A guttering flame', uk: 'Полум’я, яке не втримати' }, modality: 'visual',
      image: 'assets/cards/lantern-gutters.jpg', summary: { en: 'It dies soon after lighting.', uk: 'Гасне майже відразу після запалювання.' },
      text: { en: 'The lantern is intact, yet its flame shudders and goes out within moments of being lit.', uk: 'Ліхтар не пошкоджений, та полум’я в ньому тріпоче й за мить після запалювання гасне.' } },
    'directional-leaves': { title: { en: 'Drifting leaves', uk: 'Листя в одному напрямку' }, modality: 'environmental',
      image: 'assets/cards/directional-leaves.jpg', summary: { en: 'Petals all drift one way.', uk: 'Усі пелюстки зносить в один бік.' },
      text: { en: 'Sakura petals and leaves beside the lantern travel one way: from the side gate towards the lantern.', uk: 'Пелюстки сакури й листя біля ліхтаря зносить в одному напрямку — від бічної хвіртки до ліхтаря.' } },
    'still-pond': { title: { en: 'A still pond', uk: 'Нерухома вода' }, modality: 'environmental',
      image: 'assets/cards/still-pond.jpg', summary: { en: 'The water lies almost flat.', uk: 'Вода майже не коливається.' },
      text: { en: 'The pond surface is almost flat. The tree and the far side of the garden barely move.', uk: 'Поверхня ставка майже гладенька. Дерево та рослинність на протилежному боці саду майже нерухомі.' } },
    'caretaker-note': { title: { en: "Caretaker's note", uk: 'Записка доглядача' }, modality: 'text',
      image: 'assets/cards/caretaker-note.jpg', summary: { en: 'Haru relit it four times.', uk: 'Хару вже чотири рази запалював ліхтар.' },
      text: { en: 'Haru relit the lantern four times. The wick is new and the oil is full. The garden felt unusually still.', uk: 'Хару вже чотири рази запалював ліхтар. Ґніт новий, олії достатньо. А в саду — незвична тиша.' } },
    'gate-open': { title: { en: 'An open gate', uk: 'Відчинена хвіртка' }, modality: 'visual',
      image: 'assets/cards/gate-open.jpg', summary: { en: 'The side gate stood open.', uk: 'Бічна хвіртка стояла відчинена.' },
      text: { en: 'The side gate on the far fence had been left standing open. A narrow passage lies beyond it.', uk: 'Бічну хвіртку в дальньому паркані залишили відчиненою. За нею — вузький прохід.' } },
    'maintenance-entry': { title: { en: 'Garden logbook', uk: 'Садовий журнал' }, modality: 'text',
      image: 'assets/cards/maintenance-entry.jpg', summary: { en: 'A note on the old latch.', uk: 'Нотатка про старий засув.' },
      text: { en: 'The side gate was left open for deliveries. The old latch only holds when pressed fully home.', uk: 'Бічну хвіртку залишили відчиненою, щоб заносити припаси. Старий засув фіксує хвіртку, лише якщо засунути його до кінця.' } },
    'gate-closed-effect': { title: { en: 'A steady flame', uk: 'Рівне полум’я' }, modality: 'interactive',
      image: 'assets/cards/gate-closed-effect.jpg', summary: { en: 'Gate shut, the flame holds.', uk: 'Хвіртку зачинено — і полум’я більше не гасне.' },
      text: { en: 'With the side gate latched, the leaves lie still and the relit lantern keeps burning.', uk: 'Щойно бічну хвіртку зачиняють і фіксують засувом, листя перестає рухатися, а запалений ліхтар горить рівно.' } }
  },

  hints: [
    { en: 'Something near the lantern is moving, even though the garden seems still.', uk: 'Щось біля ліхтаря рухається, хоча в усьому саду панує тиша.' },
    { en: 'Compare the leaves beside the lantern with the pond and the trees farther away.', uk: 'Порівняйте, як поводиться листя біля ліхтаря, і подивіться на ставок та дерева вдалині.' },
    { en: 'Look for something that could guide a small current of air towards the lantern.', uk: 'Знайдіть щось, що може спрямовувати потік повітря просто до ліхтаря.' },
    { en: 'The gate has been open a long time. Visit the Past, shut it properly, then relight the lantern in the Present.', uk: 'Хвіртка відчинена вже давно. Перейдіть у Минуле й надійно її зачиніть. Потім поверніться в Сьогодення та знову запаліть ліхтар.' }
  ],

  resolution: {
    unlock: {
      requiredClues: ['directional-leaves', 'gate-open', 'gate-closed-effect'],
      // No required action: 'gate-closed-effect' can only be found after securing the gate.
      requiredActions: []
    },
    question: { en: 'What caused the lantern to keep going out?', uk: 'Чому ліхтар раз у раз гаснув?' },
    causes: [
      { id: 'oil-ran-out', label: { en: 'Out of oil', uk: 'Закінчилася олія' }, summary: { en: 'The oil cup ran dry.', uk: 'У резервуарі закінчилася олія.' },
        image: 'assets/cards/oil-ran-out.jpg',
        feedback: { en: "The caretaker's note says the oil is full.", uk: 'У записці доглядача зазначено, що олії достатньо.' } },
      { id: 'damp-wick', label: { en: 'A damp wick', uk: 'Вогкий ґніт' }, summary: { en: 'The wick was wet or worn.', uk: 'Ґніт був вологий або зношений.' },
        image: 'assets/cards/damp-wick.jpg',
        feedback: { en: 'The wick is new, and the same lantern burns steadily now.', uk: 'Ґніт новий, а тепер той самий ліхтар горить рівно.' } },
      { id: 'pond-chill', label: { en: 'Chill off the pond', uk: 'Холодне повітря від ставка' }, summary: { en: 'Cold air rose off the water.', uk: 'Від поверхні води підіймалося холодне повітря.' },
        image: 'assets/cards/pond-chill.jpg',
        feedback: { en: 'The pond is calm, and the leaves drift from the other side of the garden.', uk: 'Ставок нерухомий, а листя зносить із протилежного боку саду.' } },
      { id: 'airflow-channelled-by-gate', label: { en: 'Draft from the gate', uk: 'Протяг із боку хвіртки' }, summary: { en: 'Air ran through the open gate.', uk: 'Крізь відчинену хвіртку проходив потік повітря.' },
        image: 'assets/cards/airflow-channelled-by-gate.jpg' }
    ],
    correctCause: 'airflow-channelled-by-gate',
    maxEvidence: 3,
    acceptableEvidenceSets: [
      ['directional-leaves', 'gate-closed-effect'],
      ['gate-open', 'gate-closed-effect'],
      ['directional-leaves', 'gate-open']
    ],
    evidenceFeedback: { en: 'The cause is right, but pick clues that show air moving from the gate, or what changed once it was shut.', uk: 'Ви правильно визначили причину. Тепер оберіть підказки, які свідчать про рух повітря від хвіртки або показують, що змінилося після її зачинення.' },
    hintAfterWrong: 2,
    epilogue: { en: 'Tonight the lantern burns steadily for the remembrance.', uk: 'Цього вечора ліхтар спокійно горить під час церемонії вшанування пам’яті.' },
    explanation: { en: 'The side passage had been left open for deliveries, and the old latch never caught. The open gate funnelled a gentle breeze straight at the lantern, while the rest of the garden stayed calm. Once the gate was shut and latched, the air settled and the flame held.', uk: 'Бічну хвіртку залишили відчиненою, щоб заносити припаси, а старий засув так і не зафіксував її належним чином. Крізь хвіртку до ліхтаря проходив легкий потік повітря, хоча в решті саду панував цілковитий спокій. Коли хвіртку нарешті зачинили й надійно зафіксували засув, протяг зник — і полум’я перестало гаснути.' }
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
        if (past) return { title: { en: 'Stone lantern', uk: 'Кам’яний ліхтар' },
          body: { en: 'The same lantern, its stone sharper and less mossy. Nobody has lit it yet tonight.', uk: 'Той самий ліхтар, але камінь на ньому ще не такий обтесаний і майже без моху. Сьогодні його ще не запалювали.' } };
        if (v.lanternSteady) return { title: { en: 'Stone lantern', uk: 'Кам’яний ліхтар' },
          body: { en: 'The flame stands tall and steady behind the paper. Nothing stirs around it now.', uk: 'За паперовим абажуром полум’я горить рівно й високо. Навколо — жодного поруху.' } };
        if (ctx.lantern === 'lit') return { title: { en: 'Stone lantern', uk: 'Кам’яний ліхтар' },
          body: v.airflow ? { en: 'The flame leans hard to one side and shudders.', uk: 'Полум’я різко хилиться набік і тріпоче.' } : { en: 'The flame stands tall and steady.', uk: 'Полум’я горить рівно й високо.' } };
        if (!v.airflow && !lanternReadyToRelight(ctx.hasClue)) return { title: { en: 'Stone lantern', uk: 'Кам’яний ліхтар' },
          body: { en: 'The lantern is dark, and the air around it is still now. Before lighting it again, it would help to understand what kept putting it out. Look at what moves around it, and where that comes from.', uk: 'Ліхтар не горить, але повітря навколо нього тепер нерухоме. Перш ніж запалювати його знову, з’ясуйте, щоразу його гасило. Зверніть увагу на те, що рухається довкола, і спробуйте визначити, звідки це береться.' } };
        return {
          title: { en: 'Stone lantern', uk: 'Кам’яний ліхтар' },
          body: v.airflow
            ? { en: 'The stone is whole and the oil cup is full, but the flame is out again. Every time it is lit it trembles and dies.', uk: 'Ліхтар не пошкоджений, резервуар повний, але полум’я знову згасло. Щоразу після запалювання воно починає тремтіти й невдовзі гасне.' }
            : { en: 'The lantern is dark but ready. The air around it feels still.', uk: 'Ліхтар не горить, але все готове до запалювання. Повітря навколо нерухоме.' },
          clues: v.airflow ? ['lantern-gutters'] : [],
          actions: [{ id: 'relight-lantern', label: { en: 'Relight the lantern', uk: 'Запалити ліхтар знову' } }]
        };

      case 'nearby-leaves':
        if (v.airflow) return { title: { en: 'Leaves by the lantern', uk: 'Пелюстки біля ліхтаря' },
          body: { en: 'Pink petals from the flowering tree slip through the gap by the gate and skitter across the stones, all the same way: towards the lantern.', uk: 'Рожеві пелюстки з квітучого дерева залітають крізь щілину біля хвіртки й ковзають кам’яною доріжкою в одному напрямку — до ліхтаря.' },
          clues: ['directional-leaves'] };
        // Still air now, but the earlier drift left a trace, so the clue stays findable.
        return { title: { en: 'Leaves by the lantern', uk: 'Пелюстки біля ліхтаря' },
          body: { en: 'Petals now fall straight down by the fence. But older leaves and petals lie heaped against the lantern base, all swept from the direction of the side gate.', uk: 'Тепер пелюстки біля паркану падають просто додолу. Та старе листя й пелюстки зібралися купкою біля підніжжя ліхтаря — їх усіх нанесло з боку бічної хвіртки.' },
          clues: ['directional-leaves'] };

      case 'pond':
        return { title: { en: 'Pond', uk: 'Ставок' }, body: past
          ? { en: 'Lily pads rest on calm water.', uk: 'Листя латаття спокійно плаває на воді.' }
          : { en: 'Only a few slow rings spread from a koi below. The water is otherwise flat, and the far trees hardly stir.', uk: 'Лише кілька повільних кіл розходяться по воді від коропа кої. В іншому її поверхня гладенька, а дерева на протилежному березі майже нерухомі.' },
          clues: past ? [] : ['still-pond'] };

      case 'notice-board':
        if (past) return { title: { en: 'The garden logbook, hung on the board', uk: 'Садовий журнал на дошці оголошень' }, doc: { style: 'logbook', label: { en: 'Garden logbook', uk: 'Садовий журнал' }, pages: [
          { title: { en: 'Garden log — spring', uk: 'Садовий журнал. Весна' }, lines: [
            { en: '1st day. Swept the paths. Moss thick on the north wall.', uk: 'День перший. Підмів доріжки. На північній стіні густо розрісся мох.' },
            { en: 'Lantern wick trimmed, oil topped up.', uk: 'Підрізав ґніт у ліхтарі, долив олії.' }] },
          { title: { en: '2nd day', uk: 'День 2' }, lines: [
            { en: 'Pruned the cherry by the fence. Koi fed at dusk.', uk: 'Підрізав вишню біля паркану. Надвечір погодував коропів.' },
            { en: 'Quiet night. Not a breath of wind.', uk: 'Тиха ніч. Жодного подиху вітру.' }] },
          { title: { en: '3rd day', uk: 'День 3' }, lines: [
            { en: 'Rice and lamp oil came in through the side passage.', uk: 'Рис та олію для ламп занесли через бічний прохід.' },
            { en: 'Gate left open for the carriers.', uk: 'Залишив хвіртку відчиненою, щоб носії могли пройти.' }] },
          { title: { en: '4th day', uk: 'День 4' }, lines: [
            { en: 'More crates expected. Leave the side gate open.', uk: 'Очікуємо на нові ящики. Бічну хвіртку поки не зачиняти.' },
            { en: 'Mind: the old latch only catches when pressed fully home. Half-seated, the gate drifts open again.', uk: 'Увага: старий засув фіксує хвіртку, лише якщо засунути його до кінця. Якщо він не зайде до упору, хвіртка знову прочиниться.' }] }
        ] }, clues: ['maintenance-entry'] };
        return { title: { en: 'A note pinned to the board', uk: 'Записка на дошці оголошень' }, doc: { style: 'note', lines: [
          { en: 'To whoever passes by,', uk: 'Тому, хто це знайде,' },
          { en: 'I have lit the stone lantern four times since dusk, and four times it has gone out. The wick is new and the oil is full.', uk: 'Від самого смеркання я вже чотири рази запалював кам’яний ліхтар — і щоразу він гаснув. Ґніт новий, олії вдосталь.' },
          { en: 'Strange. The garden is so still tonight I can hear the koi turning in the pond.', uk: 'Дивно. Сьогодні в саду така тиша, що я чую, як коропи ворушаться у ставку.' },
          { en: 'Please see that it is burning before the remembrance.', uk: 'Будь ласка, подбайте, щоб до церемонії вшанування пам’яті ліхтар горів.' },
          { en: '— Haru, caretaker', uk: '— Хару, доглядач саду' }
        ] }, clues: ['caretaker-note'] };

      case 'side-gate':
        if (past) {
          if (!v.gateOpen) return { title: { en: 'Side gate', uk: 'Бічна хвіртка' },
            body: { en: 'The gate is shut now. Until you closed it, it stood wide open for the carriers. The latch sits fully seated in its catch.', uk: 'Тепер хвіртка зачинена. До цього вона стояла навстіж, щоб носії могли заносити припаси. Засув надійно зайшов у скобу.' },
            clues: ['gate-open'] };
          return { title: { en: 'Side gate', uk: 'Бічна хвіртка' },
            body: { en: 'The gate is swung wide for the delivery carriers. Cool air slips through the passage beyond. The wooden latch hangs loose.', uk: 'Хвіртку широко відчинили, щоб пропустити носіїв. Із проходу за нею тягне прохолодним повітрям. Дерев’яний засув вільно звисає.' },
            clues: ['gate-open'],
            actions: [{ id: 'open-latch', label: { en: 'Look at the latch', uk: 'Оглянути засув' }, closeup: 'latch' }] };
        }
        if (v.gateOpen) return { title: { en: 'Side gate', uk: 'Бічна хвіртка' },
          body: { en: 'Half hidden behind the flowering tree, the side gate stands ajar. A narrow passage runs behind the wall.', uk: 'Бічна хвіртка, наполовину прихована квітучим деревом, прочинена. За стіною проходить вузький прохід.' },
          clues: ['gate-open'] };
        return { title: { en: 'Side gate', uk: 'Бічна хвіртка' }, body: { en: 'The gate is shut, its old latch firmly seated. It has clearly been that way for years.', uk: 'Хвіртка зачинена, старий засув надійно зафіксований. Схоже, так вона стоїть уже багато років.' } };

      case 'delivery-crates':
        return { title: { en: 'Delivery crates', uk: 'Ящики з припасами' },
          body: { en: 'Crates of rice and lamp oil, stacked in the passage. The carriers have propped the gate wide to bring them through. The garden log on the notice board may say more.', uk: 'У проході складено ящики з рисом і ламповою олією. Носії підперли хвіртку, щоб пронести припаси. Можливо, садовий журнал на дошці оголошень розповість більше.' } };

      case 'bridge':
        return { title: { en: 'Wooden bridge', uk: 'Дерев’яний місток' }, body: past ? { en: 'Fresh planks, still pale at the edges.', uk: 'Свіжі дошки, ще світлі по краях.' } : { en: 'Worn planks, smoothed by years of footsteps.', uk: 'Старі дошки, відшліфовані тисячами кроків.' } };
      case 'flowering-tree':
        return { title: { en: 'Flowering tree', uk: 'Квітуче дерево' }, body: past
          ? { en: 'A young tree, only just taller than the fence.', uk: 'Молоде дерево, що ледь здіймається над парканом.' }
          : { en: 'The blossoms hang quietly. Not a single petal stirs.', uk: 'Квіти нерухомо звисають із гілок. Не ворухнеться жодна пелюстка.' } };
      case 'shrine':
        return { title: { en: 'Shrine', uk: 'Святилище' }, body: { en: 'Paper streamers hang from the eaves, barely stirring. Inside, a small offering waits for the ceremony.', uk: 'Під стріхою звисають паперові стрічки й ледь помітно коливаються. Усередині на церемонію чекає невелике підношення.' } };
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
        return { message: { en: 'The wick catches, and the flame rises tall and steady.', uk: 'Ґніт займається, і полум’я спалахує — високе й рівне.' }, clues: ['gate-closed-effect'] };
      }
      // The clue is recorded now: the player sees the flame shudder at once; it dies a moment later.
      return { message: { en: 'You strike a match. The wick catches, but the flame shudders at once.', uk: 'Ви запалюєте сірник. Ґніт займається, та полум’я відразу починає тремтіти.' },
        clues: ['lantern-gutters'], schedule: [{ after: 2600, action: 'lantern-check' }] };
    },
    'lantern-check': function (s, v) {
      if (s.lantern !== 'lit' || v.period !== 'present' || !v.airflow) return null;
      s.lantern = 'out';
      return { message: { en: 'The flame bends, shudders, and goes out.', uk: 'Полум’я схиляється набік, затріпотівши, — і гасне.' } };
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
      return { message: { en: 'The gate swings shut. You press the latch fully home: clack.', uk: 'Хвіртка зачиняється. Ви засуваєте засув до упору. Лунає чітке клацання.' }, record: 'secure-side-gate', clues: ['gate-open'] };
    }
  }
};
