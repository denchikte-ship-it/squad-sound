/* ============================================================
   NEON MACHINE — сучасна фізична головоломка у стилі Crazy Machines
   Розстав деталі → натисни ▶ → доведи кулю до порталу.
   ============================================================ */
(() => {
  'use strict';

  const { Engine, Bodies, Body, Composite, Events, Constraint } = Matter;
  const W = 1280;
  const H = 720;
  const BALL_R = 18;
  const TIME_LIMIT = 30; // seconds

  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');

  /* ---------------- Parts catalog ---------------- */
  const PARTS = {
    plank:    { name: 'Планка',     icon: '▬',  color: '#ffffff', w: 220, h: 24,  hint: 'Опора або міст' },
    wedge:    { name: 'Клин',       icon: '◭',  color: '#c9c9c9', w: 150, h: 110, hint: 'Схил для кулі' },
    bouncer:  { name: 'Батут',      icon: '⌇',  color: '#ffffff', w: 130, h: 26,  hint: 'Відбиває кулю вгору' },
    fan:      { name: 'Пропелер',   icon: '❋',  color: '#a6a6a6', w: 74,  h: 74,  hint: 'Дме в напрямку стрілки' },
    box:      { name: 'Ящик',       icon: '▣',  color: '#7f7f7f', w: 68,  h: 68,  hint: 'Важкий динамічний об’єкт' },
    conveyor: { name: 'Конвеєр',    icon: '≡',  color: '#e6e6e6', w: 200, h: 26,  hint: 'Котить кулю вздовж стрілки' },
    glove:    { name: 'Рукавиця',   icon: '◈',  color: '#bdbdbd', w: 70,  h: 52,  hint: 'Відштовхує кулю ударом' },
    seesaw:   { name: 'Качки',      icon: '⋈',  color: '#d9d9d9', w: 180, h: 16,  hint: 'Перекидається й запускає кулю' },
    gear:     { name: 'Шестерня',   icon: '⚙',  color: '#a8a8a8', w: 64,  h: 64,  r: 32, hint: 'Лопає кульки дотиком' }
  };

  /* ---------------- Levels ---------------- */
  const ALL_BUDGET = { plank: 0, wedge: 0, bouncer: 0, fan: 0, box: 0, conveyor: 0, glove: 0, seesaw: 0, gear: 0 };
  const bud = (o) => ({ ...ALL_BUDGET, ...o });

  const LEVELS = [
    {
      id: 'l1',
      name: 'Перший запуск',
      goalType: 'portal',
      goalText: 'Мета: довести кулю до порталу.',
      hint: 'Куля скочується зі схилу, але попереду провалля. Поставте планки мостом, щоб вона докотилась до порталу праворуч.',
      budget: bud({ plank: 4, wedge: 1 }),
      par: 3,
      ball: { x: 150, y: 390 },
      goal: { x: 1130, y: 618, r: 52 },
      scenery: [
        { x: 300, y: 520, w: 430, h: 26, angle: 0.2, style: 'platform' },
        { x: 270, y: 700, w: 540, h: 60, style: 'ground' },
        { x: 1085, y: 702, w: 390, h: 60, angle: 0.05, style: 'ground' },
        { x: 1268, y: 560, w: 24, h: 320, style: 'wall' }
      ]
    },
    {
      id: 'l2',
      name: 'Пружинний стрибок',
      goalType: 'portal',
      goalText: 'Мета: довести кулю до порталу.',
      hint: 'Портал висить над платформою. Розмістіть пружинні площадки так, щоб відбити кулю вгору-праворуч.',
      budget: bud({ plank: 3, wedge: 1, bouncer: 2 }),
      par: 3,
      ball: { x: 300, y: 110 },
      goal: { x: 1060, y: 376, r: 52 },
      scenery: [
        { x: 640, y: 700, w: 1280, h: 60, style: 'ground' },
        { x: 1040, y: 440, w: 440, h: 24, style: 'platform' },
        { x: 1268, y: 560, w: 24, h: 320, style: 'wall' }
      ]
    },
    {
      id: 'l3',
      name: 'Сила вітру',
      goalType: 'portal',
      goalText: 'Мета: довести кулю до порталу.',
      hint: 'Провалля посередині. Пропелери дмуть у напрямку стрілки — розверніть їх поворотом і подуйте кулю крізь прірву, а планками добудуйте міст.',
      budget: bud({ plank: 3, wedge: 1, bouncer: 1, fan: 2 }),
      par: 3,
      ball: { x: 150, y: 630 },
      goal: { x: 1140, y: 618, r: 52 },
      scenery: [
        { x: 270, y: 700, w: 540, h: 60, style: 'ground' },
        { x: 1090, y: 700, w: 380, h: 60, style: 'ground' },
        { x: 22, y: 520, w: 44, h: 380, style: 'wall' }
      ]
    },
    {
      // --- З Тим-механіки: конвеєр → кошик ---
      id: 'l5',
      name: 'Конвеєр',
      goalType: 'sensor',
      goalText: 'Мета: занести кулю в кошик.',
      hint: 'Куля скочується зі схилу й падає на грядку. Провалля посередині — перекрийте його двома конвеєрами: вони котять кулю в напрямку стрілки аж до кошика праворуч. Куля вкочується в кошик і завдання виконано.',
      budget: bud({ plank: 1, conveyor: 2, fan: 1 }),
      par: 3,
      ball: { x: 150, y: 350 },
      ballStyle: 'basketball',
      sensor: { kind: 'basket', x: 1010, y: 638, w: 100, h: 64, need: 1 },
      scenery: [
        { x: 280, y: 430, w: 430, h: 26, angle: 0.2, style: 'platform' },
        { x: 270, y: 700, w: 540, h: 60, style: 'ground' },
        { x: 1115, y: 702, w: 430, h: 60, style: 'ground' },
        { x: 1268, y: 560, w: 24, h: 320, style: 'wall' }
      ]
    },
    {
      // --- З Тим-механіки: шестерні лопають кульки ---
      id: 'l6',
      name: 'Кульки на вітрі',
      goalType: 'pops',
      goalText: 'Мета: лопнути всі кульки.',
      hint: 'Кульки повільно злітають вгору й хитаються з боку в бік. Поставте шестерні їм на шлях — будь-який дотик лопає кульку. Пропелер може здути кульку вбік, якщо хочете точніше.',
      budget: bud({ gear: 2, fan: 1, plank: 2 }),
      par: 3,
      ball: null,
      popsNeed: 2,
      balloons: [
        { x: 360, y: 600, phase: 0 },
        { x: 900, y: 640, phase: 2.2 }
      ],
      scenery: [
        { x: 640, y: 700, w: 1280, h: 60, style: 'ground' },
        { x: 640, y: 14, w: 1280, h: 28, style: 'wall' }
      ]
    },
    {
      // --- З Тим-механіки: рукавиця → обруч ---
      id: 'l7',
      name: 'Рукавиця',
      goalType: 'sensor',
      goalText: 'Мета: закинути кулю в обруч.',
      hint: 'Куля скочується зі схилу й зривається вниз. Поставте рукавицю їй назустріч — вона вдарить кулю вгору-праворуч прямо в обруч. Напрямок удару задається поворотом деталі.',
      budget: bud({ plank: 2, wedge: 1, bouncer: 1, glove: 1 }),
      par: 2,
      ball: { x: 150, y: 420 },
      ballStyle: 'basketball',
      sensor: { kind: 'hoop', x: 1040, y: 330, r: 58, need: 1 },
      scenery: [
        { x: 290, y: 540, w: 430, h: 26, angle: 0.18, style: 'platform' },
        { x: 640, y: 700, w: 1280, h: 60, style: 'ground' },
        { x: 1268, y: 560, w: 24, h: 320, style: 'wall' }
      ]
    },
    {
      // --- З Тим-механіки: качки запускають кулю ---
      id: 'l8',
      name: 'Качки',
      goalType: 'portal',
      goalText: 'Мета: довести кулю до порталу.',
      hint: 'Куля летить зі схилу прямо на піднятий кінець качок. Ті перекидаються під ударом і запускають кулю вгору-праворуч. Поставте качки під траєкторію, а планками підправте напрямок.',
      budget: bud({ plank: 3, wedge: 1, bouncer: 1, fan: 1, seesaw: 1 }),
      par: 2,
      ball: { x: 150, y: 330 },
      ballStyle: 'bowling',
      goal: { x: 1010, y: 215, r: 52 },
      scenery: [
        { x: 290, y: 460, w: 430, h: 26, angle: 0.2, style: 'platform' },
        { x: 640, y: 700, w: 1280, h: 60, style: 'ground' },
        { x: 1268, y: 560, w: 24, h: 320, style: 'wall' }
      ]
    },
    {
      // --- Новий: три кульки, більше шестерень ---
      id: 'l9',
      name: 'Кульки-тріо',
      goalType: 'pops',
      goalText: 'Мета: лопнути всі три кульки.',
      hint: 'Тепер три кульки злітають у різні боки. Розставте шестерні їм на шлях (дві вже позначені підказками), а пропелером підправте напрямок, якщо кулька йде повз.',
      budget: bud({ gear: 3, fan: 2, plank: 3 }),
      par: 4,
      ball: null,
      popsNeed: 3,
      balloons: [
        { x: 300, y: 640, phase: 0 },
        { x: 640, y: 660, phase: 1.6 },
        { x: 980, y: 640, phase: 3.1 }
      ],
      scenery: [
        { x: 640, y: 700, w: 1280, h: 60, style: 'ground' },
        { x: 640, y: 14, w: 1280, h: 28, style: 'wall' }
      ]
    },
    {
      // --- Новий: конвеєр + пропелер → кошик вище ---
      id: 'l10',
      name: 'Сходи конвеєрів',
      goalType: 'sensor',
      goalText: 'Мета: занести кулю в кошик.',
      hint: 'Кошик стоїть на високій полиці праворуч. Спочатку перекрийте провалля конвеєрами, а тоді підштовхніть кулю пропелером угору-праворуч, щоб вона залізла на полицю.',
      budget: bud({ plank: 3, conveyor: 2, fan: 2, bouncer: 1, wedge: 1 }),
      par: 4,
      ball: { x: 150, y: 350 },
      ballStyle: 'basketball',
      sensor: { kind: 'basket', x: 1120, y: 426, w: 100, h: 64, need: 1 },
      scenery: [
        { x: 280, y: 430, w: 430, h: 26, angle: 0.2, style: 'platform' },
        { x: 270, y: 700, w: 540, h: 60, style: 'ground' },
        { x: 800, y: 702, w: 460, h: 60, style: 'ground' },
        { x: 1120, y: 470, w: 300, h: 24, style: 'platform' },
        { x: 1268, y: 340, w: 24, h: 760, style: 'wall' }
      ]
    },
    {
      // --- Новий: дві рукавиці поспіль → обруч ---
      id: 'l11',
      name: 'Ланцюжок ударів',
      goalType: 'sensor',
      goalText: 'Мета: закинути кулю в обруч.',
      hint: 'Обруч висить угорі праворуч. Перша рукавиця відправляє кулю вгору, друга добиває вправо — в обруч. Напрямок кожного задається поворотом деталі (R).',
      budget: bud({ plank: 3, wedge: 1, bouncer: 1, glove: 2, fan: 1 }),
      par: 4,
      ball: { x: 150, y: 420 },
      ballStyle: 'basketball',
      sensor: { kind: 'hoop', x: 1080, y: 250, r: 58, need: 1 },
      scenery: [
        { x: 290, y: 540, w: 430, h: 26, angle: 0.18, style: 'platform' },
        { x: 640, y: 700, w: 1280, h: 60, style: 'ground' },
        { x: 1268, y: 420, w: 24, h: 600, style: 'wall' }
      ]
    },
    {
      // --- Новий: качки + конвеєр фінал ---
      id: 'l12',
      name: 'Фінальний ланцюг',
      goalType: 'portal',
      goalText: 'Мета: довести кулю до порталу.',
      hint: 'Куля летить зі схилу. Схопіть її качками, відправте вгору на конвеєр, а конвеєр доправить до порталу вгорі праворуч. Можна й по-іншому — бюджет щедрий.',
      budget: bud({ plank: 4, wedge: 1, bouncer: 2, fan: 1, conveyor: 2, glove: 1, seesaw: 1 }),
      par: 5,
      ball: { x: 150, y: 330 },
      ballStyle: 'bowling',
      goal: { x: 1120, y: 170, r: 52 },
      scenery: [
        { x: 290, y: 460, w: 430, h: 26, angle: 0.2, style: 'platform' },
        { x: 640, y: 700, w: 1280, h: 60, style: 'ground' },
        { x: 950, y: 430, w: 420, h: 24, style: 'platform' },
        { x: 1268, y: 340, w: 24, h: 760, style: 'wall' }
      ]
    },
    {
      id: 'l13',
      name: 'Пісочниця',
      goalType: 'portal',
      goalText: 'Мета: довести кулю до порталу.',
      hint: 'Творіть без обмежень: конвеєри, рукавиці, качки, шестерні та все наше. Доведіть кулю до порталу або просто пограйтесь із фізикою.',
      budget: bud({ plank: 99, wedge: 99, bouncer: 99, fan: 99, box: 99, conveyor: 99, glove: 99, seesaw: 99, gear: 99 }),
      par: 3,
      sandbox: true,
      ball: { x: 190, y: 150 },
      goal: { x: 1110, y: 618, r: 52 },
      scenery: [
        { x: 640, y: 700, w: 1280, h: 60, style: 'ground' },
        { x: 420, y: 470, w: 320, h: 22, style: 'platform' },
        { x: 930, y: 350, w: 300, h: 22, style: 'platform' },
        { x: 1268, y: 560, w: 24, h: 320, style: 'wall' }
      ]
    }
  ];

  /* ---------------- State ---------------- */
  let mode = 'edit'; // edit | playing | paused | won | failed
  let levelIndex = 0;
  let parts = [];
  let history = [];
  let placing = null;      // part type being placed
  let selectedUid = null;
  let dragging = false;
  let dragMoved = false;
  let dragOff = { x: 0, y: 0 };
  let mouse = { x: -999, y: -999, inside: false };
  let uidSeq = 1;

  let engine = null;
  let ballBody = null;
  let dynamicBodies = [];
  let fanDefs = [];
  let bouncerBodies = [];
  let conveyorDefs = [];
  let gloveDefs = [];
  let seesawDefs = [];
  let gearDefs = [];
  let balloons = [];        // ручна симуляція кульок (зльоти, хитання, лопання)
  let sensorDef = null;     // { kind, x, y, w, h/r, need, scored }
  let poppedCount = 0;
  let scoredCount = 0;
  let playStart = 0;
  let pausedAt = 0;
  let pausedTotal = 0;
  let lastStep = 0;
  let spin = 0;
  let timeNow = 0;

  let confetti = [];
  let soundOn = true;
  let audioCtx = null;
  let lastBounceSound = 0;
  let stuckTime = 0;

  /* ---------------- Storage ---------------- */
  const loadJSON = (key, fallback) => {
    try { return JSON.parse(localStorage.getItem(key)) || fallback; } catch (e) { return fallback; }
  };
  const saveJSON = (key, val) => { try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {} };

  let progress = loadJSON('nm_progress', {});
  let drafts = loadJSON('nm_drafts', {});

  const saveDraft = () => {
    drafts[LEVELS[levelIndex].id] = parts;
    saveJSON('nm_drafts', drafts);
  };

  /* ---------------- DOM ---------------- */
  const $ = (id) => document.getElementById(id);
  const els = {
    palette: $('palette-list'),
    note: $('palette-note'),
    chips: $('level-chips'),
    play: $('btn-play'),
    stop: $('btn-stop'),
    undo: $('btn-undo'),
    clear: $('btn-clear'),
    sound: $('btn-sound'),
    hud: $('hud'),
    hudStatus: $('hud-status'),
    hudTimer: $('hud-timer'),
    hudProgress: $('hud-progress'),
    hint: $('hint-float'),
    inspector: $('inspector-body'),
    levelHint: $('level-hint'),
    statParts: $('stat-parts'),
    statLevel: $('stat-level'),
    win: $('win-overlay'),
    winStars: $('win-stars'),
    winStats: $('win-stats'),
    winGoal: $('win-goal'),
    winNext: $('win-next'),
    winRetry: $('win-retry'),
    toast: $('toast')
  };

  /* ---------------- Helpers ---------------- */
  function toast(msg) {
    els.toast.textContent = msg;
    els.toast.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => els.toast.classList.remove('show'), 2200);
  }

  function tone(freq, dur = 0.09, type = 'sine', vol = 0.05, delay = 0) {
    if (!soundOn) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const t0 = audioCtx.currentTime + delay;
      const o = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g);
      g.connect(audioCtx.destination);
      o.start(t0);
      o.stop(t0 + dur + 0.03);
    } catch (e) {}
  }

  const sfx = {
    place: () => { tone(620, 0.08, 'triangle', 0.05); tone(880, 0.07, 'triangle', 0.04, 0.05); },
    select: () => tone(920, 0.05, 'sine', 0.03),
    remove: () => tone(300, 0.1, 'sawtooth', 0.035),
    play: () => { tone(340, 0.12, 'sawtooth', 0.04); tone(680, 0.14, 'triangle', 0.045, 0.08); },
    bounce: () => tone(180 + Math.random() * 60, 0.07, 'square', 0.03),
    win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.06, i * 0.09)),
    fail: () => [330, 247, 175].forEach((f, i) => tone(f, 0.2, 'sine', 0.05, i * 0.12))
  };

  const level = () => LEVELS[levelIndex];
  const usedCount = (type) => parts.filter((p) => p.type === type).length;
  const budgetLeft = (type) => level().budget[type] - usedCount(type);
  const isSandbox = () => !!level().sandbox;

  function pushHistory() {
    history.push(JSON.stringify(parts));
    if (history.length > 40) history.shift();
  }

  function undo() {
    if (mode !== 'edit' || history.length === 0) { toast('Немає що відміняти'); return; }
    parts = JSON.parse(history.pop());
    selectedUid = null;
    saveDraft();
    renderPalette();
    renderInspector();
    tone(420, 0.08, 'sine', 0.04);
  }

  /* ---------------- Palette ---------------- */
  function renderPalette() {
    els.palette.innerHTML = Object.entries(PARTS).map(([type, def]) => {
      const left = budgetLeft(type);
      const active = placing === type;
      const count = isSandbox() ? '∞' : `${Math.max(0, left)}`;
      return `
        <button class="part-btn ${active ? 'active' : ''}" data-part="${type}" style="--pc:${def.color}" ${left <= 0 ? 'disabled' : ''} title="${def.name} — лишилось ${isSandbox() ? '∞' : Math.max(0, left)}">
          <span class="part-count ${left <= 0 && !isSandbox() ? 'zero' : ''}">${count}</span>
          <span class="part-icon">${def.icon}</span>
          <span class="part-meta"><strong>${def.name}</strong><span>${def.hint}</span></span>
        </button>`;
    }).join('');
  }

  els.palette.addEventListener('click', (e) => {
    if (mode !== 'edit') { toast('Спершу зупиніть симуляцію'); return; }
    const btn = e.target.closest('[data-part]');
    if (!btn) return;
    const type = btn.dataset.part;
    if (budgetLeft(type) <= 0) { toast('Ліміт деталей вичерпано'); return; }
    placing = placing === type ? null : type;
    selectedUid = null;
    renderPalette();
    renderInspector();
    if (placing) toast(`Оберіть місце для «${PARTS[type].name}» (Esc — скасувати)`);
  });

  /* ---------------- Level chips ---------------- */
  function renderChips() {
    els.chips.innerHTML = LEVELS.map((lv, i) => {
      const pr = progress[lv.id];
      const stars = pr ? '★'.repeat(pr.stars) : '';
      return `<button class="level-chip ${i === levelIndex ? 'active' : ''}" data-level="${i}">
        ${i + 1}. ${lv.name} <span class="stars">${stars}</span>
      </button>`;
    }).join('');
  }

  els.chips.addEventListener('click', (e) => {
    const chip = e.target.closest('[data-level]');
    if (!chip) return;
    loadLevel(Number(chip.dataset.level));
  });

  /* ---------------- Level loading ---------------- */
  function loadLevel(idx) {
    stopWorld(true);
    levelIndex = idx;
    placing = null;
    selectedUid = null;
    history = [];
    const saved = drafts[level().id];
    parts = saved ? JSON.parse(JSON.stringify(saved)) : [];
    renderChips();
    renderPalette();
    renderInspector();
    const lv = level();
    els.levelHint.textContent = lv.goalText ? `${lv.goalText} ${lv.hint}` : lv.hint;
    els.statLevel.textContent = `${idx + 1} / ${LEVELS.length} · ${lv.name}`;
    showHint(level().hint);
    tone(520, 0.08, 'triangle', 0.04);
  }

  let hintTimer = null;
  function showHint(text) {
    els.hint.textContent = text;
    els.hint.classList.add('show');
    clearTimeout(hintTimer);
    hintTimer = setTimeout(() => els.hint.classList.remove('show'), 7000);
  }

  /* ---------------- Inspector ---------------- */
  function getSelected() {
    return parts.find((p) => p.uid === selectedUid) || null;
  }

  function renderInspector() {
    const p = getSelected();
    const totalParts = parts.length;
    els.statParts.textContent = isSandbox()
      ? `${totalParts} деталей · безліміт`
      : `${totalParts} / ${Object.values(level().budget).reduce((a, b) => a + b, 0)} деталей`;

    if (!p) {
      els.inspector.innerHTML = `
        <div class="inspector-empty">
          Нічого не вибрано.<br><br>
          1. Оберіть деталь ліворуч.<br>
          2. Клацніть на полі, щоб поставити.<br>
          3. Клацніть на деталь, щоб повертати чи міняти розмір.<br>
          4. Натисніть <b>▶ Запустити</b>.
        </div>`;
      return;
    }

    const def = PARTS[p.type];
    const deg = Math.round(((p.angle * 180) / Math.PI) % 360);
    els.inspector.innerHTML = `
      <div class="sel-name">
        <span class="part-icon" style="--pc:${def.color}; background:${def.color}">${def.icon}</span>
        <strong>${def.name}</strong>
      </div>
      <div class="ctrl-row">
        <label>Поворот <output id="out-rot">${deg}°</output></label>
        <input type="range" id="ctrl-rot" min="-180" max="180" step="1" value="${deg}" />
      </div>
      <div class="ctrl-row">
        <label>Розмір <output id="out-scale">${p.scale.toFixed(2)}×</output></label>
        <input type="range" id="ctrl-scale" min="0.5" max="2" step="0.05" value="${p.scale}" />
      </div>
      <div class="sel-actions">
        <button id="ctrl-rotate90">↻ 90°</button>
        <button id="ctrl-dup">Копія</button>
        <button id="ctrl-del" class="danger">Видалити</button>
      </div>`;

    const rot = $('ctrl-rot');
    const scale = $('ctrl-scale');
    rot.addEventListener('pointerdown', pushHistory, { once: true });
    rot.addEventListener('input', () => {
      p.angle = (Number(rot.value) * Math.PI) / 180;
      $('out-rot').textContent = `${rot.value}°`;
    });
    rot.addEventListener('change', saveDraft);
    scale.addEventListener('pointerdown', pushHistory, { once: true });
    scale.addEventListener('input', () => {
      p.scale = Number(scale.value);
      $('out-scale').textContent = `${p.scale.toFixed(2)}×`;
    });
    scale.addEventListener('change', saveDraft);

    $('ctrl-rotate90').addEventListener('click', () => {
      pushHistory();
      p.angle += Math.PI / 2;
      saveDraft();
      renderInspector();
    });
    $('ctrl-dup').addEventListener('click', () => {
      if (budgetLeft(p.type) <= 0 && !isSandbox()) { toast('Ліміт деталей вичерпано'); return; }
      pushHistory();
      const copy = { ...p, uid: uidSeq++, x: Math.min(W - 30, p.x + 36), y: p.y };
      parts.push(copy);
      selectedUid = copy.uid;
      saveDraft();
      renderPalette();
      renderInspector();
      sfx.place();
    });
    $('ctrl-del').addEventListener('click', deleteSelected);
  }

  function deleteSelected() {
    const p = getSelected();
    if (!p) return;
    pushHistory();
    parts = parts.filter((x) => x.uid !== p.uid);
    selectedUid = null;
    saveDraft();
    renderPalette();
    renderInspector();
    sfx.remove();
  }

  /* ---------------- Placement / pointer ---------------- */
  function canvasPoint(e) {
    const r = canvas.getBoundingClientRect();
    let x = ((e.clientX - r.left) / r.width) * W;
    let y = ((e.clientY - r.top) / r.height) * H;
    if (e.shiftKey) { x = Math.round(x / 10) * 10; y = Math.round(y / 10) * 10; }
    return { x, y };
  }

  function pointInPart(p, x, y) {
    const dx = x - p.x;
    const dy = y - p.y;
    if (p.type === 'gear') {
      return Math.hypot(dx, dy) <= (PARTS.gear.r || 32) * p.scale + 4;
    }
    const c = Math.cos(-p.angle);
    const s = Math.sin(-p.angle);
    const lx = dx * c - dy * s;
    const ly = dx * s + dy * c;
    const hw = (PARTS[p.type].w * p.scale) / 2;
    const hh = (PARTS[p.type].h * p.scale) / 2;
    if (p.type === 'wedge') {
      // triangle: top-left, bottom-right, bottom-left (local, centered)
      const tri = wedgeVerts(p);
      return pointInTriangle({ x: lx, y: ly }, tri[0], tri[1], tri[2]);
    }
    return Math.abs(lx) <= hw && Math.abs(ly) <= hh;
  }

  function pointInTriangle(p, a, b, c) {
    const d1 = sign(p, a, b);
    const d2 = sign(p, b, c);
    const d3 = sign(p, c, a);
    const neg = d1 < 0 || d2 < 0 || d3 < 0;
    const pos = d1 > 0 || d2 > 0 || d3 > 0;
    return !(neg && pos);
  }
  const sign = (p1, p2, p3) => (p1.x - p3.x) * (p2.y - p3.y) - (p2.x - p3.x) * (p1.y - p3.y);

  // Wedge verts centered on centroid so body & drawing match
  function wedgeVerts(p) {
    const w = PARTS.wedge.w * p.scale;
    const h = PARTS.wedge.h * p.scale;
    const raw = [
      { x: -w / 2, y: -h / 2 },
      { x: w / 2, y: h / 2 },
      { x: -w / 2, y: h / 2 }
    ];
    const cx = (raw[0].x + raw[1].x + raw[2].x) / 3;
    const cy = (raw[0].y + raw[1].y + raw[2].y) / 3;
    return raw.map((v) => ({ x: v.x - cx, y: v.y - cy }));
  }

  function placePart(type, x, y) {
    if (budgetLeft(type) <= 0) { toast('Ліміт деталей вичерпано'); placing = null; renderPalette(); return; }
    const def = PARTS[type];
    const clamped = {
      x: Math.max(30, Math.min(W - 30, x)),
      y: Math.max(30, Math.min(H - 30, y))
    };
    pushHistory();
    const DEFAULT_ANGLE = { seesaw: 0.3, glove: -0.75 };
    const part = { uid: uidSeq++, type, x: clamped.x, y: clamped.y, angle: DEFAULT_ANGLE[type] || 0, scale: 1 };
    parts.push(part);
    selectedUid = part.uid;
    saveDraft();
    sfx.place();
    renderPalette();
    renderInspector();
    if (budgetLeft(type) <= 0) {
      placing = null;
      renderPalette();
      toast('Ліміт цієї деталі вичерпано');
    }
  }

  canvas.addEventListener('pointerdown', (e) => {
    if (e.button === 2) return;
    if (mode !== 'edit') return;
    const pt = canvasPoint(e);

    if (placing) {
      placePart(placing, pt.x, pt.y);
      return;
    }

    const hit = [...parts].reverse().find((p) => pointInPart(p, pt.x, pt.y));
    if (hit) {
      selectedUid = hit.uid;
      dragging = true;
      dragMoved = false;
      dragOff = { x: hit.x - pt.x, y: hit.y - pt.y };
      canvas.setPointerCapture(e.pointerId);
      sfx.select();
      renderInspector();
    } else {
      selectedUid = null;
      renderInspector();
    }
  });

  canvas.addEventListener('pointermove', (e) => {
    const pt = canvasPoint(e);
    mouse = { x: pt.x, y: pt.y, inside: true };
    if (dragging && mode === 'edit') {
      const p = getSelected();
      if (p) {
        let nx = pt.x + dragOff.x;
        let ny = pt.y + dragOff.y;
        if (e.shiftKey) { nx = Math.round(nx / 10) * 10; ny = Math.round(ny / 10) * 10; }
        p.x = Math.max(20, Math.min(W - 20, nx));
        p.y = Math.max(20, Math.min(H - 20, ny));
        dragMoved = true;
      }
    }
  });

  canvas.addEventListener('pointerup', () => {
    if (dragging && dragMoved) saveDraft();
    dragging = false;
  });
  canvas.addEventListener('pointerleave', () => { mouse.inside = false; });
  canvas.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    if (placing) { placing = null; renderPalette(); return; }
    selectedUid = null;
    renderInspector();
  });

  /* ---------------- Physics world ---------------- */
  function buildWorld() {
    engine = Engine.create({ gravity: { x: 0, y: 1, scale: 0.001 } });
    engine.positionIterations = 8;
    engine.velocityIterations = 8;
    const lv = level();

    // scenery
    lv.scenery.forEach((s) => {
      const b = Bodies.rectangle(s.x, s.y, s.w, s.h, {
        isStatic: true,
        angle: s.angle || 0,
        friction: 0.15,
        restitution: 0.05
      });
      Composite.add(engine.world, b);
    });

    // parts
    fanDefs = [];
    bouncerBodies = [];
    dynamicBodies = [];
    conveyorDefs = [];
    gloveDefs = [];
    seesawDefs = [];
    gearDefs = [];
    balloons = (lv.balloons || []).map((b) => ({
      ax: b.x, x: b.x, y: b.y, phase: b.phase || 0, vy: -1.2, blow: 0, popped: false
    }));
    poppedCount = 0;
    scoredCount = 0;
    sensorDef = lv.sensor ? { ...lv.sensor, scored: false } : null;

    // кошик: високий правий бортик стоїть на землі, лівий бік відкритий
    if (sensorDef && sensorDef.kind === 'basket') {
      const s = sensorDef;
      const t = 12;
      [
        Bodies.rectangle(s.x + s.w / 2 - t / 2, s.y, t, s.h, { isStatic: true, friction: 0.3 })
      ].forEach((b) => Composite.add(engine.world, b));
    }

    parts.forEach((p) => {
      const def = PARTS[p.type];
      const w = def.w * p.scale;
      const h = def.h * p.scale;
      let body;
      if (p.type === 'wedge') {
        const verts = wedgeVerts(p).map((v) => ({ x: v.x, y: v.y }));
        body = Bodies.fromVertices(p.x, p.y, [verts], { isStatic: true, friction: 0.35 }, true);
        if (!body) body = Bodies.rectangle(p.x, p.y, w, h, { isStatic: true, angle: p.angle });
        Body.setAngle(body, p.angle);
      } else if (p.type === 'box') {
        body = Bodies.rectangle(p.x, p.y, w, h, {
          angle: p.angle, friction: 0.4, restitution: 0.12, density: 0.002
        });
        dynamicBodies.push(body);
      } else if (p.type === 'conveyor') {
        body = Bodies.rectangle(p.x, p.y, w, h, { isStatic: true, angle: p.angle, friction: 0.9 });
        conveyorDefs.push({ body, part: p });
      } else if (p.type === 'glove') {
        body = Bodies.rectangle(p.x, p.y, w, h, { isStatic: true, angle: p.angle, friction: 0.4, restitution: 0.3 });
        gloveDefs.push({ uid: p.uid, body, part: p, state: 'idle', timer: 0, ext: 0, punched: false, cd: 0 });
      } else if (p.type === 'gear') {
        body = Bodies.circle(p.x, p.y, def.r * p.scale, { isStatic: true, friction: 0.2 });
        gearDefs.push({ body, scale: p.scale });
      } else if (p.type === 'seesaw') {
        body = Bodies.rectangle(p.x, p.y, w, h, {
          density: 0.005, friction: 0.35, frictionAir: 0.05, angle: p.angle, restitution: 0.1
        });
        seesawDefs.push({ uid: p.uid, body, part: p, flipCd: 0 });
        Composite.add(engine.world, body);
        Composite.add(engine.world, Constraint.create({
          pointA: { x: p.x, y: p.y }, bodyB: body, pointB: { x: 0, y: 0 }, stiffness: 1, length: 0
        }));
        return; // тіло вже додано
      } else {
        body = Bodies.rectangle(p.x, p.y, w, h, {
          isStatic: true, angle: p.angle, friction: 0.06, restitution: p.type === 'bouncer' ? 1 : 0.1
        });
      }
      body.plugin = { partType: p.type };
      if (p.type === 'fan') fanDefs.push({ body, angle: p.angle });
      if (p.type === 'bouncer') bouncerBodies.push(body);
      Composite.add(engine.world, body);
    });

    // ball (деякі рівні без кулі — наприклад, «Кульки на вітрі»)
    ballBody = null;
    if (lv.ball) {
      const style = lv.ballStyle || 'chrome';
      const opts = { friction: 0.03, frictionAir: 0.0015, restitution: 0.12, density: 0.0022 };
      if (style === 'basketball') { opts.restitution = 0.45; opts.density = 0.0018; }
      if (style === 'bowling') { opts.restitution = 0.08; opts.density = 0.004; opts.friction = 0.05; }
      ballBody = Bodies.circle(lv.ball.x, lv.ball.y, BALL_R, opts);
      ballBody.plugin = { partType: 'ball' };
      Composite.add(engine.world, ballBody);
    }

    Events.on(engine, 'collisionStart', (ev) => {
      if (mode !== 'playing') return;
      ev.pairs.forEach((pair) => {
        const a = pair.bodyA;
        const b = pair.bodyB;

        // рукавиця: дотик кулі → удар
        if (a === ballBody || b === ballBody) {
          const g = gloveDefs.find((gd) => gd.body === a || gd.body === b);
          if (g && g.state === 'idle' && g.cd <= 0) {
            g.state = 'out'; g.timer = 0; g.punched = false;
            tone(220, 0.07, 'square', 0.04);
          }
          const sd = seesawDefs.find((s) => s.body === a || s.body === b);
          if (sd) seesawHit(sd, ballBody);
        }

        const isBouncer = bouncerBodies.includes(a) || bouncerBodies.includes(b);
        const other = bouncerBodies.includes(a) ? b : a;

        if (isBouncer && (other === ballBody || dynamicBodies.includes(other))) {
          // батут: відбиваємо вздовж нормалі площадки з гарантованим мінімальним імпульсом
          const pad = bouncerBodies.includes(a) ? a : b;
          const n = { x: Math.sin(pad.angle), y: -Math.cos(pad.angle) };
          const v = other.velocity;
          const vn = v.x * n.x + v.y * n.y;
          if (vn < -0.6) { // лише якщо куля рухається ДО площадки
            const e = 1.5;
            let nv = {
              x: v.x - (1 + e) * vn * n.x,
              y: v.y - (1 + e) * vn * n.y
            };
            // мінімальна швидкість відскоку, щоб батут завжди «працював»
            const out = nv.x * n.x + nv.y * n.y;
            const MIN_OUT = 13;
            if (out < MIN_OUT) {
              nv = { x: nv.x + (MIN_OUT - out) * n.x, y: nv.y + (MIN_OUT - out) * n.y };
            }
            Body.setVelocity(other, nv);
            const now = performance.now();
            if (now - lastBounceSound > 140) { lastBounceSound = now; sfx.bounce(); }
          }
        } else if ((a === ballBody || b === ballBody)) {
          const speed = Math.hypot(ballBody.velocity.x, ballBody.velocity.y);
          const now = performance.now();
          if (speed > 7 && now - lastBounceSound > 220) { lastBounceSound = now; sfx.bounce(); }
        }
      });
    });
  }

  function applyFans() {
    if (!fanDefs.length || !ballBody) return;
    const targets = [ballBody, ...dynamicBodies];
    fanDefs.forEach((fan) => {
      const dir = { x: Math.cos(fan.angle), y: Math.sin(fan.angle) };
      const R = 420;
      targets.forEach((b) => {
        const dx = b.position.x - fan.body.position.x;
        const dy = b.position.y - fan.body.position.y;
        const along = dx * dir.x + dy * dir.y;
        if (along <= 0 || along > R) return;
        const perp = Math.abs(dx * dir.y - dy * dir.x);
        if (perp > along * 0.6 + 52) return;
        const falloff = 1 - along / R;
        const f = 0.005 * b.mass * falloff;
        Body.applyForce(b, b.position, { x: dir.x * f, y: dir.y * f });
      });
    });
  }

  /* ---------------- Конвеєри ---------------- */
  const CONVEYOR_SPEED = 7;
  function updateConveyors() {
    if (!conveyorDefs.length) return;
    const targets = [ballBody, ...dynamicBodies].filter(Boolean);
    conveyorDefs.forEach((c) => {
      const def = PARTS.conveyor;
      const w = def.w * c.part.scale;
      const h = def.h * c.part.scale;
      const dir = { x: Math.cos(c.part.angle), y: Math.sin(c.part.angle) };
      const cc = Math.cos(-c.part.angle);
      const ss = Math.sin(-c.part.angle);
      targets.forEach((b) => {
        const dx = b.position.x - c.body.position.x;
        const dy = b.position.y - c.body.position.y;
        const lx = dx * cc - dy * ss;
        const ly = dx * ss + dy * cc;
        if (Math.abs(lx) > w / 2 + 4) return;
        if (ly < -h / 2 - BALL_R - 14 || ly > -h / 2 + 8) return; // куля зверху
        const v = b.velocity;
        Body.setVelocity(b, {
          x: v.x + (dir.x * CONVEYOR_SPEED - v.x) * 0.18,
          y: v.y + (dir.y * CONVEYOR_SPEED - v.y) * 0.18
        });
      });
    });
  }

  /* ---------------- Рукавиця ---------------- */
  function updateGloves(dt) {
    gloveDefs.forEach((g) => {
      if (g.cd > 0) g.cd -= dt;
      const maxExt = 84 * g.part.scale;
      const reach = PARTS.glove.w * g.part.scale / 2;
      if (g.state === 'out') {
        g.timer += dt;
        const t = Math.min(1, g.timer / 140);
        g.ext = maxExt * t;
        if (!g.punched && t >= 0.55) {
          g.punched = true;
          const a = g.part.angle;
          const d = { x: Math.cos(a), y: Math.sin(a) };
          const fx = g.part.x + d.x * (reach + g.ext);
          const fy = g.part.y + d.y * (reach + g.ext);
          const targets = [ballBody, ...dynamicBodies].filter(Boolean);
          let hit = false;
          targets.forEach((b) => {
            const nearFist = Math.hypot(b.position.x - fx, b.position.y - fy) < 56 * g.part.scale;
            const nearBody = Math.hypot(b.position.x - g.part.x, b.position.y - g.part.y) < 105 * g.part.scale;
            if (nearFist || nearBody) {
              Body.setVelocity(b, { x: d.x * 21, y: d.y * 21 });
              hit = true;
            }
          });
          if (hit) {
            spawnBurst(fx, fy, 12);
            tone(160, 0.1, 'sawtooth', 0.05);
          }
        }
        if (t >= 1) { g.state = 'hold'; g.timer = 0; }
      } else if (g.state === 'hold') {
        g.timer += dt;
        if (g.timer >= 180) { g.state = 'back'; g.timer = 0; }
      } else if (g.state === 'back') {
        g.timer += dt;
        const t = Math.min(1, g.timer / 300);
        g.ext = maxExt * (1 - t);
        if (t >= 1) { g.ext = 0; g.state = 'idle'; g.cd = 450; }
      }
    });
  }

  /* ---------------- Качки ---------------- */
  function seesawHit(s, ball) {
    if (s.flipCd > 0 || !ball) return;
    const angle = s.body.angle;
    const dx = ball.position.x - s.body.position.x;
    const dy = ball.position.y - s.body.position.y;
    const c = Math.cos(-angle);
    const sn = Math.sin(-angle);
    const lx = dx * c - dy * sn;
    const halfW = (PARTS.seesaw.w * s.part.scale) / 2;
    if (Math.abs(lx) < halfW * 0.3) return;          // по центру не рахується
    const surfaceY = lx * Math.sin(angle);            // < 0 → кінець піднято
    const speed = Math.hypot(ball.velocity.x, ball.velocity.y);
    if (surfaceY > -3 || speed < 4 || ball.velocity.y < 0.5) return;
    s.flipCd = 900;
    const launch = -Math.sign(lx);                    // у бік опущеного кінця
    Body.setAngularVelocity(s.body, launch * 0.32);
    Body.setVelocity(ball, { x: launch * 12.5, y: -2 });
    spawnBurst(ball.position.x, ball.position.y, 14);
    tone(300, 0.09, 'triangle', 0.05);
    tone(600, 0.1, 'triangle', 0.04, 0.06);
  }

  /* ---------------- Кульки (ручна симуляція) ---------------- */
  function updateBalloons(dt) {
    if (!balloons.length) return;
    const t = timeNow / 1000;
    const step = dt / 16.7;
    for (const b of balloons) {
      if (b.popped) continue;
      // повільний зліт
      b.vy += (-1.25 - b.vy) * Math.min(1, 0.02 * step);
      b.y += b.vy * step;
      // хитання навколо якоря + здування від пропелерів
      b.x = b.ax + Math.sin(t * 1.15 + b.phase) * 42 + b.blow;
      b.blow *= (1 - Math.min(0.9, 0.005 * step));
      fanDefs.forEach((fan) => {
        const dir = { x: Math.cos(fan.angle), y: Math.sin(fan.angle) };
        const dx = b.x - fan.body.position.x;
        const dy = b.y - fan.body.position.y;
        const along = dx * dir.x + dy * dir.y;
        if (along <= 0 || along > 420) return;
        const perp = Math.abs(dx * dir.y - dy * dir.x);
        if (perp > along * 0.6 + 52) return;
        const falloff = 1 - along / 420;
        b.blow += dir.x * 1.6 * falloff * step;
        b.y += dir.y * 0.7 * falloff * step;
      });
      // межі
      if (b.y < 44) { b.y = 44; b.vy = 0; }
      if (b.x < 26) { b.x = 26; b.blow = Math.abs(b.blow) * 0.4; }
      if (b.x > W - 26) { b.x = W - 26; b.blow = -Math.abs(b.blow) * 0.4; }
      // лопання: дотик до шестерні або до кулі
      let boom = false;
      for (const g of gearDefs) {
        const gr = PARTS.gear.r * g.scale;
        if (Math.hypot(b.x - g.body.position.x, b.y - g.body.position.y) < gr + 21) { boom = true; break; }
      }
      if (!boom && ballBody && Math.hypot(b.x - ballBody.position.x, b.y - ballBody.position.y) < BALL_R + 21) boom = true;
      if (boom) popBalloon(b);
    }
  }

  function popBalloon(b) {
    if (b.popped) return;
    b.popped = true;
    poppedCount++;
    spawnBurst(b.x, b.y, 22);
    tone(880, 0.08, 'sine', 0.05);
    tone(1240, 0.1, 'sine', 0.04, 0.05);
    toast(`Кулька лопнула! ${poppedCount}/${level().popsNeed || 1}`);
  }

  function spawnBurst(x, y, n = 14) {
    const colors = ['#ffffff', '#d9d9d9', '#a8a8a8', '#e6e6e6'];
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 2 + Math.random() * 7;
      confetti.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 2,
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 0.4,
        size: 4 + Math.random() * 6,
        color: colors[(Math.random() * colors.length) | 0],
        life: 1
      });
    }
  }

  function startPlay() {
    if (mode !== 'edit') return;
    if (parts.length === 0) { toast('Спершу поставте хоча б одну деталь'); return; }
    buildWorld();
    mode = 'playing';
    playStart = performance.now();
    pausedTotal = 0;
    stuckTime = 0;
    lastStep = performance.now();
    confetti = [];
    els.win.hidden = true;
    els.play.textContent = '⏸ Пауза';
    els.play.classList.add('running');
    els.stop.hidden = false;
    els.hud.classList.add('show');
    setHud();
    sfx.play();
    toast('Симуляція запущена!');
  }

  function pausePlay() {
    if (mode !== 'playing') return;
    mode = 'paused';
    pausedAt = performance.now();
    els.play.textContent = '▶ Продовжити';
    els.hudStatus.textContent = '⏸ ПАУЗА';
    tone(400, 0.08, 'sine', 0.04);
  }

  function resumePlay() {
    if (mode !== 'paused') return;
    pausedTotal += performance.now() - pausedAt;
    lastStep = performance.now();
    mode = 'playing';
    els.play.textContent = '⏸ Пауза';
    setHud();
    tone(560, 0.08, 'sine', 0.04);
  }

  function stopWorld(silent = false) {
    if (engine) {
      Composite.clear(engine.world, false);
      Engine.clear(engine);
    }
    engine = null;
    ballBody = null;
    dynamicBodies = [];
    fanDefs = [];
    bouncerBodies = [];
    conveyorDefs = [];
    gloveDefs = [];
    seesawDefs = [];
    gearDefs = [];
    balloons = [];
    sensorDef = null;
    poppedCount = 0;
    scoredCount = 0;
    mode = 'edit';
    els.play.textContent = '▶ Запустити';
    els.play.classList.remove('running');
    els.stop.hidden = true;
    els.hud.classList.remove('show');
    els.win.hidden = true;
    confetti = [];
    if (!silent) toast('Повернення до редактора');
  }

  function elapsedSeconds() {
    const end = mode === 'paused' ? pausedAt : performance.now();
    return (end - playStart - pausedTotal) / 1000;
  }

  function setHud() {
    if (mode === 'playing') els.hudStatus.textContent = '● СИМУЛЯЦІЯ';
    if (mode === 'paused') els.hudStatus.textContent = '⏸ ПАУЗА';
    const left = Math.max(0, TIME_LIMIT - elapsedSeconds());
    els.hudTimer.textContent = isSandbox() ? `${elapsedSeconds().toFixed(1)}с` : `${left.toFixed(1)}с`;
    els.hudTimer.parentElement.classList.toggle('warn', !isSandbox() && left < 6);
    if (els.hudProgress) {
      const lv = level();
      let prog = '';
      if (lv.goalType === 'pops') prog = `🎈 ${poppedCount}/${lv.popsNeed || 1}`;
      else if (lv.goalType === 'sensor') prog = `${lv.sensor.kind === 'hoop' ? '◎ Обруч' : '▣ Кошик'} ${scoredCount}/${lv.sensor.need || 1}`;
      els.hudProgress.textContent = prog;
      els.hudProgress.parentElement.hidden = !prog;
    }
  }

  /* ---------------- Win / fail ---------------- */
  function checkGoal() {
    const lv = level();
    if (lv.goalType === 'pops') {
      if (poppedCount >= (lv.popsNeed || 1)) winLevel();
      return;
    }
    if (lv.goalType === 'sensor') {
      if (!sensorDef || sensorDef.scored || !ballBody || mode !== 'playing') return;
      const s = sensorDef;
      const bx = ballBody.position.x;
      const by = ballBody.position.y;
      let inside = false;
      if (s.kind === 'basket') {
        // Чіткий хітбокс: центр кулі має бути всередині намальованої чаші
        // (під верхнім краєм, над дном, між бортиками з урахуванням конуса та правого бортика)
        const top = s.y - s.h / 2;
        const bot = s.y + s.h / 2;
        const t = Math.min(1, Math.max(0, (by - top) / s.h));
        const inset = 8 * t;                                    // звуження чаші донизу
        const leftEdge = s.x - s.w / 2 + inset + 4;
        const rightEdge = Math.min(s.x + s.w / 2 - inset, s.x + s.w / 2 - 12) - 4;
        inside = by > top + 6 && by < bot + 4 && bx > leftEdge && bx < rightEdge;
      } else {
        // Чіткий хітбокс: центр кулі має пройти крізь відкриття обруча
        inside = Math.hypot(bx - s.x, by - s.y) < s.r - 4;
      }
      if (inside) {
        sensorDef.scored = true;
        scoredCount++;
        spawnBurst(ballBody.position.x, ballBody.position.y, 24);
        tone(660, 0.12, 'triangle', 0.06);
        tone(990, 0.16, 'triangle', 0.05, 0.09);
        if (scoredCount >= (s.need || 1)) winLevel();
        else toast('Ціль досягнута!');
      }
      return;
    }
    // портал
    if (!ballBody) return;
    const g = lv.goal;
    const d = Math.hypot(ballBody.position.x - g.x, ballBody.position.y - g.y);
    if (d < g.r - 6) winLevel();
  }

  function checkFail() {
    if (!ballBody) return;
    const { x, y } = ballBody.position;
    if (y > H + 80 || x < -80 || x > W + 80) failLevel('Куля впала за межі майданчика');
  }

  function checkStuck(dt) {
    if (!ballBody || mode !== 'playing') return;
    const speed = Math.hypot(ballBody.velocity.x, ballBody.velocity.y);
    if (speed < 0.45) {
      stuckTime += dt;
      if (stuckTime > 3500) failLevel('Куля застрягла — спробуйте іншу розвʼязку');
    } else {
      stuckTime = 0;
    }
  }

  function winLevel() {
    if (mode === 'won') return;
    mode = 'won';
    const used = parts.length;
    const par = level().par;
    const stars = isSandbox() ? 1 : used <= par ? 3 : used <= par + 1 ? 2 : 1;

    if (!isSandbox()) {
      const prev = progress[level().id];
      if (!prev || stars > prev.stars) {
        progress[level().id] = { stars, done: true };
        saveJSON('nm_progress', progress);
      }
    }

    els.winStars.innerHTML = isSandbox()
      ? '<span class="on">★</span>'
      : [1, 2, 3].map((i) => `<span class="${i <= stars ? 'on' : 'off'}">★</span>`).join('');
    const lv = level();
    const goalDesc = lv.goalType === 'pops'
      ? `Кульок лопнуло: ${poppedCount}`
      : lv.goalType === 'sensor'
        ? (lv.sensor.kind === 'hoop' ? 'Куля в обручі' : 'Куля в кошику')
        : 'Портал досягнуто';
    els.winStats.textContent = isSandbox()
      ? `${goalDesc} · деталей: ${used}`
      : `${goalDesc} · деталей ${used} з параболи ${par} · час ${elapsedSeconds().toFixed(1)}с`;
    if (els.winGoal) {
      els.winGoal.textContent = lv.goalType === 'pops'
        ? 'Усі кульки лопнули'
        : lv.goalType === 'sensor'
          ? (lv.sensor.kind === 'hoop' ? 'Куля в обручі' : 'Куля в кошику')
          : 'Куля дісталась порталу';
    }
    els.winNext.hidden = levelIndex >= LEVELS.length - 1;
    els.win.hidden = false;

    els.play.textContent = '▶ Запустити';
    els.play.classList.remove('running');
    els.stop.hidden = true;
    els.hudStatus.textContent = '★ ПЕРЕМОГА';
    spawnConfetti();
    sfx.win();
    renderChips();
  }

  function failLevel(reason) {
    if (mode === 'failed') return;
    mode = 'failed';
    els.hudStatus.textContent = '✖ НЕ ВДАЛОСЬ';
    els.hudTimer.parentElement.classList.add('warn');
    toast(reason);
    sfx.fail();
    setTimeout(() => { if (mode === 'failed') stopWorld(true); }, 1400);
  }

  /* ---------------- Confetti ---------------- */
  function spawnConfetti() {
    const colors = ['#ffffff', '#d9d9d9', '#a8a8a8', '#7f7f7f', '#e6e6e6', '#c9c9c9'];
    confetti = Array.from({ length: 130 }, () => ({
      x: W / 2 + (Math.random() - 0.5) * 300,
      y: H / 2 - 60,
      vx: (Math.random() - 0.5) * 14,
      vy: -Math.random() * 12 - 3,
      rot: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.4,
      size: 6 + Math.random() * 8,
      color: colors[(Math.random() * colors.length) | 0],
      life: 1
    }));
  }

  function updateConfetti() {
    confetti.forEach((c) => {
      c.vy += 0.35;
      c.x += c.vx;
      c.y += c.vy;
      c.rot += c.vr;
      if (c.y > H + 20) { c.y = H + 20; c.vy *= -0.4; c.vx *= 0.8; }
      c.life -= 0.004;
    });
    confetti = confetti.filter((c) => c.life > 0);
  }

  /* ---------------- Rendering ---------------- */
  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawBackground() {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#0c0c0c');
    g.addColorStop(1, '#050505');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    ctx.lineWidth = 1;
    for (let x = 0; x <= W; x += 40) {
      ctx.strokeStyle = x % 200 === 0 ? 'rgba(255,255,255,0.10)' : 'rgba(255,255,255,0.04)';
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    }
    for (let y = 0; y <= H; y += 40) {
      ctx.strokeStyle = y % 200 === 0 ? 'rgba(255,255,255,0.10)' : 'rgba(255,255,255,0.04)';
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }

    const vign = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.95);
    vign.addColorStop(0, 'rgba(0,0,0,0)');
    vign.addColorStop(1, 'rgba(0,0,0,0.55)');
    ctx.fillStyle = vign;
    ctx.fillRect(0, 0, W, H);
  }

  function drawScenery(s) {
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(s.angle || 0);
    const isGround = s.style === 'ground';
    const isWall = s.style === 'wall';
    const color = isGround ? '#ffffff' : isWall ? '#b5b5b5' : '#e0e0e0';

    ctx.shadowColor = 'rgba(0,0,0,0.5)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 8;
    roundRect(-s.w / 2, -s.h / 2, s.w, s.h, 10);
    ctx.fillStyle = isGround ? '#101010' : '#161616';
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;

    // neon top edge
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.5;
    ctx.shadowColor = color;
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.moveTo(-s.w / 2 + 8, -s.h / 2 + 1.5);
    ctx.lineTo(s.w / 2 - 8, -s.h / 2 + 1.5);
    ctx.stroke();
    ctx.shadowBlur = 0;

    // hatch
    ctx.strokeStyle = 'rgba(255,255,255,0.05)';
    ctx.lineWidth = 1;
    for (let x = -s.w / 2 + 14; x < s.w / 2; x += 26) {
      ctx.beginPath();
      ctx.moveTo(x, -s.h / 2 + 6);
      ctx.lineTo(x - 8, s.h / 2 - 4);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawGoal(g) {
    const t = timeNow / 1000;
    const pulse = 1 + Math.sin(t * 3) * 0.06;
    ctx.save();
    ctx.translate(g.x, g.y);

    // outer glow ring
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 4;
    ctx.shadowColor = '#ffffff';
    ctx.shadowBlur = 30;
    ctx.beginPath();
    ctx.arc(0, 0, g.r * pulse, 0, Math.PI * 2);
    ctx.stroke();

    // rotating dashed ring
    ctx.save();
    ctx.rotate(t * 0.9);
    ctx.strokeStyle = 'rgba(255,255,255,0.95)';
    ctx.lineWidth = 3;
    ctx.setLineDash([14, 12]);
    ctx.beginPath();
    ctx.arc(0, 0, g.r - 12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    ctx.setLineDash([]);

    // portal core
    const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, g.r - 18);
    grad.addColorStop(0, 'rgba(255,255,255,0.98)');
    grad.addColorStop(0.35, 'rgba(255,255,255,0.5)');
    grad.addColorStop(1, 'rgba(255,255,255,0.1)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, g.r - 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    // star
    ctx.fillStyle = '#fff';
    ctx.font = '700 30px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('★', 0, 1);
    ctx.restore();
  }

  function drawPart(p, ghost = false) {
    const def = PARTS[p.type];
    const w = def.w * p.scale;
    const h = def.h * p.scale;
    let px = p.x;
    let py = p.y;
    let pa = p.angle;
    if (p.type === 'seesaw' && mode !== 'edit') {
      const sd = seesawDefs.find((s) => s.uid === p.uid);
      if (sd) { px = sd.body.position.x; py = sd.body.position.y; pa = sd.body.angle; }
    }
    ctx.save();
    ctx.globalAlpha = ghost ? 0.45 : 1;
    ctx.translate(px, py);
    ctx.rotate(pa);

    const stroke = def.color;

    if (p.type === 'plank') {
      roundRect(-w / 2, -h / 2, w, h, 7);
      ctx.fillStyle = '#1a1a1a';
      ctx.fill();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 2;
      ctx.shadowColor = stroke;
      ctx.shadowBlur = ghost ? 0 : 10;
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      [-w / 2 + 14, w / 2 - 14].forEach((bx) => {
        ctx.beginPath(); ctx.arc(bx, 0, 3.5, 0, Math.PI * 2); ctx.fill();
      });
    } else if (p.type === 'bouncer') {
      // spring coils
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 3;
      ctx.shadowColor = stroke;
      ctx.shadowBlur = ghost ? 0 : 12;
      const coils = 5;
      ctx.beginPath();
      for (let i = 0; i <= coils * 2; i++) {
        const x = -w / 2 + (i / (coils * 2)) * w;
        const y = i % 2 === 0 ? h / 2 : -h / 2 + 4;
        i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.stroke();
      // pad
      roundRect(-w / 2, -h / 2 - 6, w, 12, 6);
      ctx.fillStyle = '#242424';
      ctx.fill();
      ctx.stroke();
      ctx.shadowBlur = 0;
    } else if (p.type === 'fan') {
      // housing
      ctx.beginPath();
      ctx.arc(0, 0, w / 2, 0, Math.PI * 2);
      ctx.fillStyle = '#141414';
      ctx.fill();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 2.5;
      ctx.shadowColor = stroke;
      ctx.shadowBlur = ghost ? 0 : 12;
      ctx.stroke();
      ctx.shadowBlur = 0;

      // blades
      ctx.save();
      ctx.rotate(spin);
      ctx.fillStyle = stroke;
      for (let i = 0; i < 3; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI * 2) / 3);
        ctx.beginPath();
        ctx.ellipse(w * 0.17, 0, w * 0.17, w * 0.07, 0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
      ctx.beginPath();
      ctx.arc(0, 0, 6, 0, Math.PI * 2);
      ctx.fillStyle = '#0a0f0d';
      ctx.fill();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 2;
      ctx.stroke();

      // direction arrow
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(w / 2 + 6, 0);
      ctx.lineTo(w / 2 + 22, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(w / 2 + 22, 0);
      ctx.lineTo(w / 2 + 14, -7);
      ctx.moveTo(w / 2 + 22, 0);
      ctx.lineTo(w / 2 + 14, 7);
      ctx.stroke();
    } else if (p.type === 'wedge') {
      const verts = wedgeVerts(p);
      ctx.beginPath();
      ctx.moveTo(verts[0].x, verts[0].y);
      ctx.lineTo(verts[1].x, verts[1].y);
      ctx.lineTo(verts[2].x, verts[2].y);
      ctx.closePath();
      ctx.fillStyle = '#191919';
      ctx.fill();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 2.5;
      ctx.shadowColor = stroke;
      ctx.shadowBlur = ghost ? 0 : 10;
      ctx.stroke();
      ctx.shadowBlur = 0;
    } else if (p.type === 'box') {
      roundRect(-w / 2, -h / 2, w, h, 8);
      ctx.fillStyle = '#161616';
      ctx.fill();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 2.5;
      ctx.shadowColor = stroke;
      ctx.shadowBlur = ghost ? 0 : 10;
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-w / 2 + 8, -h / 2 + 8); ctx.lineTo(w / 2 - 8, h / 2 - 8);
      ctx.moveTo(w / 2 - 8, -h / 2 + 8); ctx.lineTo(-w / 2 + 8, h / 2 - 8);
      ctx.stroke();
    } else if (p.type === 'conveyor') {
      // корпус
      roundRect(-w / 2, -h / 2, w, h, h / 2);
      ctx.fillStyle = '#141414';
      ctx.fill();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 2;
      ctx.shadowColor = stroke;
      ctx.shadowBlur = ghost ? 0 : 8;
      ctx.stroke();
      ctx.shadowBlur = 0;
      // рухомі насічки
      const step = 22;
      const off = (timeNow / 14) % step;
      ctx.strokeStyle = 'rgba(255,255,255,0.6)';
      ctx.lineWidth = 2;
      for (let tx = -w / 2 + h / 2 + off; tx < w / 2 - h / 2; tx += step) {
        ctx.beginPath();
        ctx.moveTo(tx, -h / 2 + 4);
        ctx.lineTo(tx, -h / 2 + 10);
        ctx.stroke();
      }
      // ролики
      [-w / 2 + h / 2, w / 2 - h / 2].forEach((rx) => {
        ctx.beginPath(); ctx.arc(rx, 0, h * 0.3, 0, Math.PI * 2);
        ctx.fillStyle = '#222'; ctx.fill();
        ctx.strokeStyle = stroke; ctx.lineWidth = 1.5; ctx.stroke();
        ctx.beginPath(); ctx.arc(rx, 0, 2.5, 0, Math.PI * 2);
        ctx.fillStyle = stroke; ctx.fill();
      });
      // стрілка напрямку
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 2.5;
      const ay = -h / 2 - 12;
      ctx.beginPath();
      ctx.moveTo(-16, ay); ctx.lineTo(16, ay);
      ctx.moveTo(16, ay); ctx.lineTo(9, ay - 6);
      ctx.moveTo(16, ay); ctx.lineTo(9, ay + 6);
      ctx.stroke();
    } else if (p.type === 'glove') {
      const gd = gloveDefs.find((g) => g.uid === p.uid);
      const ext = gd ? gd.ext : 0;
      // задня частина
      roundRect(-w / 2, -h / 2 + 5, w * 0.34, h - 10, 7);
      ctx.fillStyle = '#161616';
      ctx.fill();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 2;
      ctx.shadowColor = stroke;
      ctx.shadowBlur = ghost ? 0 : 8;
      ctx.stroke();
      ctx.shadowBlur = 0;
      // кулак, що вистрілює
      const fistX = w * 0.16 + ext;
      const fs = h * 0.92;
      roundRect(fistX - fs / 2, -fs / 2, fs, fs, 12);
      ctx.fillStyle = '#262626';
      ctx.fill();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 2.5;
      ctx.shadowColor = stroke;
      ctx.shadowBlur = ghost ? 0 : (ext > 4 ? 16 : 8);
      ctx.stroke();
      ctx.shadowBlur = 0;
      // фаланги
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.lineWidth = 1.5;
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(fistX - fs * 0.28, i * fs * 0.24);
        ctx.lineTo(fistX + fs * 0.28, i * fs * 0.24);
        ctx.stroke();
      }
    } else if (p.type === 'seesaw') {
      // опора — у нерозвернутому вигляді
      ctx.save();
      ctx.rotate(-pa);
      ctx.beginPath();
      ctx.moveTo(0, 2);
      ctx.lineTo(-17, 32);
      ctx.lineTo(17, 32);
      ctx.closePath();
      ctx.fillStyle = '#1a1a1a';
      ctx.fill();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
      // дошка
      roundRect(-w / 2, -h / 2, w, h, 6);
      ctx.fillStyle = '#242424';
      ctx.fill();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 2.5;
      ctx.shadowColor = stroke;
      ctx.shadowBlur = ghost ? 0 : 10;
      ctx.stroke();
      ctx.shadowBlur = 0;
      // ось
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fillStyle = stroke;
      ctx.fill();
    } else if (p.type === 'gear') {
      const r = (def.r || 32) * p.scale;
      ctx.save();
      ctx.rotate(spin * 0.35);
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 2;
      ctx.shadowColor = stroke;
      ctx.shadowBlur = ghost ? 0 : 10;
      // зубці
      for (let i = 0; i < 8; i++) {
        ctx.save();
        ctx.rotate((i / 8) * Math.PI * 2);
        roundRect(r * 0.7, -r * 0.14, r * 0.34, r * 0.28, 3);
        ctx.fillStyle = '#1e1e1e';
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      // корпус
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.76, 0, Math.PI * 2);
      ctx.fillStyle = '#161616';
      ctx.fill();
      ctx.stroke();
      ctx.shadowBlur = 0;
      // отвір
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.24, 0, Math.PI * 2);
      ctx.fillStyle = '#0a0a0a';
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  function drawSelection(p) {
    const def = PARTS[p.type];
    const w = def.w * p.scale;
    const h = def.h * p.scale;
    const pad = 8;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([8, 7]);
    ctx.lineDashOffset = -timeNow / 60;
    if (p.type === 'gear') {
      ctx.beginPath();
      ctx.arc(0, 0, (PARTS.gear.r || 32) * p.scale + 8, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.strokeRect(-w / 2 - pad, -h / 2 - pad, w + pad * 2, h + pad * 2);
    }
    ctx.setLineDash([]);
    // corner handles
    ctx.fillStyle = def.color;
    if (p.type === 'gear') {
      ctx.beginPath();
      ctx.arc(0, -((PARTS.gear.r || 32) * p.scale + 8), 5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sy]) => {
        ctx.beginPath();
        ctx.arc(sx * (w / 2 + pad), sy * (h / 2 + pad), 5, 0, Math.PI * 2);
        ctx.fill();
      });
    }
    ctx.restore();
  }

  function drawBall(body) {
    const lv = level();
    const x = body ? body.position.x : (lv.ball ? lv.ball.x : W / 2);
    const y = body ? body.position.y : (lv.ball ? lv.ball.y : H / 2);
    const style = lv.ballStyle || 'chrome';
    ctx.save();
    if (style === 'bowling') {
      ctx.shadowColor = '#ffffff';
      ctx.shadowBlur = 20;
      ctx.fillStyle = '#2b2b2b';
      ctx.beginPath(); ctx.arc(x, y, BALL_R, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(255,255,255,0.6)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath(); ctx.arc(x - 6, y - 7, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0a0a0a';
      [[-4, -2], [3, -5], [0, 5]].forEach(([ox, oy]) => {
        ctx.beginPath(); ctx.arc(x + ox, y + oy, 2.6, 0, Math.PI * 2); ctx.fill();
      });
    } else if (style === 'basketball') {
      ctx.shadowColor = '#ffffff';
      ctx.shadowBlur = 22;
      ctx.fillStyle = '#1e1e1e';
      ctx.beginPath(); ctx.arc(x, y, BALL_R, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(x, y, BALL_R, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x, y - BALL_R); ctx.lineTo(x, y + BALL_R); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x - BALL_R, y); ctx.lineTo(x + BALL_R, y); ctx.stroke();
      ctx.beginPath(); ctx.arc(x, y, BALL_R * 0.55, 0, Math.PI * 2); ctx.stroke();
    } else {
      ctx.shadowColor = '#ffffff';
      ctx.shadowBlur = 28;
      const g = ctx.createRadialGradient(x - 6, y - 7, 3, x, y, BALL_R);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.45, '#f0f0f0');
      g.addColorStop(1, '#9d9d9d');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, BALL_R, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    ctx.restore();
  }

  /* ---------------- Цілі: кошик і обруч ---------------- */
  function drawSensor(s) {
    const done = !!(sensorDef && sensorDef.scored);
    ctx.save();
    if (s.kind === 'basket') {
      const { x, y, w, h } = s;
      ctx.shadowColor = '#ffffff';
      ctx.shadowBlur = done ? 26 : 10;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      // відкрита ліворуч чаша: дно + правий бортик + верхній край
      ctx.beginPath();
      ctx.moveTo(x - w / 2, y - h / 2);
      ctx.lineTo(x + w / 2, y - h / 2);
      ctx.lineTo(x + w / 2 - 8, y + h / 2);
      ctx.lineTo(x - w / 2 + 8, y + h / 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x - w / 2, y - h / 2);
      ctx.lineTo(x - w / 2 + 8, y + h / 2);
      ctx.stroke();
      ctx.shadowBlur = 0;
      // сітка
      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(255,255,255,0.4)';
      for (let i = 1; i < 5; i++) {
        const t = i / 5;
        const xt = x - w / 2 + (w * t);
        const xb = x - w / 2 + 8 + ((w - 16) * t);
        ctx.beginPath();
        ctx.moveTo(xt, y - h / 2);
        ctx.lineTo(xb, y + h / 2);
        ctx.stroke();
      }
      for (let i = 1; i < 3; i++) {
        const yy = y - h / 2 + (h * i) / 3;
        const inset = 8 * (i / 3);
        ctx.beginPath();
        ctx.moveTo(x - w / 2 + inset, yy);
        ctx.lineTo(x + w / 2 - inset, yy);
        ctx.stroke();
      }
      // область зарахування (чіткий хітбокс) — пунктир, поки не зараховано
      if (!done) {
        ctx.save();
        ctx.setLineDash([5, 5]);
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = 'rgba(255,255,255,0.35)';
        ctx.beginPath();
        ctx.moveTo(x - w / 2 + 4, y - h / 2 + 6);
        ctx.lineTo(x + w / 2 - 16, y - h / 2 + 6);
        ctx.lineTo(x + w / 2 - 16, y + h / 2);
        ctx.lineTo(x - w / 2 + 12, y + h / 2);
        ctx.closePath();
        ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = done ? '#ffffff' : 'rgba(255,255,255,0.55)';
      ctx.font = '700 17px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(done ? '✓' : 'кошик', x, y - h / 2 - 16);
    } else {
      // обруч
      const { x, y, r } = s;
      ctx.shadowColor = '#ffffff';
      ctx.shadowBlur = done ? 30 : 14;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.shadowBlur = 0;
      // щит праворуч
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.strokeRect(x + r + 10, y - r * 0.8, 10, r * 1.7);
      // сітка
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      for (let i = 0; i <= 5; i++) {
        const a = Math.PI * 0.15 + (i / 5) * Math.PI * 0.7;
        ctx.beginPath();
        ctx.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
        ctx.lineTo(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55 + r * 0.75);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(x - r * 0.6, y + r * 0.95);
      ctx.lineTo(x + r * 0.6, y + r * 0.95);
      ctx.stroke();
      // область зарахування (чіткий хітбокс) — пунктир, поки не зараховано
      if (!done) {
        ctx.save();
        ctx.setLineDash([6, 6]);
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = 'rgba(255,255,255,0.4)';
        ctx.beginPath();
        ctx.arc(x, y, r - 4, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = done ? '#ffffff' : 'rgba(255,255,255,0.55)';
      ctx.font = '700 17px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(done ? '✓' : 'обруч', x, y - r - 18);
    }
    ctx.restore();
  }

  /* ---------------- Кульки ---------------- */
  function drawBalloons() {
    const t = timeNow / 1000;
    const r = 21;
    balloons.forEach((b) => {
      if (b.popped) return;
      ctx.save();
      // нитка
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(b.x, b.y + r + 3);
      ctx.quadraticCurveTo(b.x + 10, b.y + r + 16, b.x + Math.sin(t * 2) * 7, b.y + r + 30);
      ctx.stroke();
      // тіло
      ctx.shadowColor = '#ffffff';
      ctx.shadowBlur = 16;
      const g = ctx.createRadialGradient(b.x - 7, b.y - 8, 3, b.x, b.y, r);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.5, '#dcdcdc');
      g.addColorStop(1, '#8a8a8a');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(b.x, b.y, r, r * 1.08, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      // вузлик
      ctx.fillStyle = '#cfcfcf';
      ctx.beginPath();
      ctx.moveTo(b.x - 4, b.y + r * 1.05);
      ctx.lineTo(b.x + 4, b.y + r * 1.05);
      ctx.lineTo(b.x, b.y + r * 1.05 + 6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    });
  }

  function drawFanAir() {
    if (mode !== 'playing' && mode !== 'paused') return;
    fanDefs.forEach((fan) => {
      const px = fan.body.position.x;
      const py = fan.body.position.y;
      const dir = { x: Math.cos(fan.angle), y: Math.sin(fan.angle) };
      ctx.save();
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      for (let i = 1; i <= 3; i++) {
        const d = 60 + i * 70 + ((timeNow / 18) % 70);
        if (d > 330) continue;
        const x = px + dir.x * d;
        const y = py + dir.y * d;
        const nx = -dir.y;
        const ny = dir.x;
        ctx.globalAlpha = 0.7 - i * 0.16;
        ctx.beginPath();
        ctx.moveTo(x - nx * 14 - dir.x * 10, y - ny * 14 - dir.y * 10);
        ctx.lineTo(x, y);
        ctx.lineTo(x + nx * 14 - dir.x * 10, y + ny * 14 - dir.y * 10);
        ctx.stroke();
      }
      ctx.restore();
    });
  }

  function drawConfetti() {
    confetti.forEach((c) => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, c.life));
      ctx.translate(c.x, c.y);
      ctx.rotate(c.rot);
      ctx.fillStyle = c.color;
      ctx.fillRect(-c.size / 2, -c.size / 4, c.size, c.size / 2);
      ctx.restore();
    });
  }

  function render() {
    drawBackground();
    const lv = level();
    lv.scenery.forEach(drawScenery);
    if (lv.goalType === 'sensor' && lv.sensor) drawSensor(lv.sensor);
    else if (lv.goal) drawGoal(lv.goal);
    drawFanAir();
    parts.forEach((p) => drawPart(p, false));

    if (mode === 'edit' && placing && mouse.inside) {
      drawPart({ uid: -1, type: placing, x: mouse.x, y: mouse.y, angle: 0, scale: 1 }, true);
    }

    if (lv.ball || ballBody) drawBall(ballBody);
    drawBalloons();

    if (mode === 'edit') {
      const sel = getSelected();
      if (sel) drawSelection(sel);
    }

    drawConfetti();
  }

  /* ---------------- Main loop ---------------- */
  function loop(now) {
    timeNow = now;
    spin += 0.16;

    if (mode === 'playing' && engine && !menuOpen) {
      const dt = Math.min(now - lastStep, 40);
      lastStep = now;
      applyFans();
      Engine.update(engine, dt);
      updateConveyors();
      updateGloves(dt);
      updateBalloons(dt);
      checkGoal();
      if (mode === 'playing') checkFail();
      if (mode === 'playing') checkStuck(dt);
      if (mode === 'playing' && !isSandbox() && elapsedSeconds() >= TIME_LIMIT) {
        failLevel('Час вичерпано!');
      }
      setHud();
    }

    if (confetti.length) updateConfetti();

    render();
    requestAnimationFrame(loop);
  }

  /* ---------------- Toolbar ---------------- */
  els.play.addEventListener('click', () => {
    if (mode === 'edit') startPlay();
    else if (mode === 'playing') pausePlay();
    else if (mode === 'paused') resumePlay();
  });
  els.stop.addEventListener('click', () => stopWorld());
  els.undo.addEventListener('click', undo);
  els.clear.addEventListener('click', () => {
    if (mode !== 'edit') { toast('Спершу зупиніть симуляцію'); return; }
    if (!parts.length) { toast('Поле вже порожнє'); return; }
    pushHistory();
    parts = [];
    selectedUid = null;
    placing = null;
    saveDraft();
    renderPalette();
    renderInspector();
    toast('Поле очищено');
    sfx.remove();
  });
  els.sound.addEventListener('click', () => {
    soundOn = !soundOn;
    els.sound.classList.toggle('off', !soundOn);
    els.sound.textContent = soundOn ? '🔊' : '🔇';
    if (soundOn) tone(660, 0.08, 'sine', 0.04);
  });

  els.winRetry.addEventListener('click', () => {
    stopWorld(true);
    startPlay();
  });
  els.winNext.addEventListener('click', () => {
    if (levelIndex < LEVELS.length - 1) loadLevel(levelIndex + 1);
  });

  /* ---------------- Keyboard ---------------- */
  document.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT') return;
    if (menuOpen) {
      if (e.key === 'Escape' && settingsOverlay && !settingsOverlay.hidden) setSettings(false);
      return;
    }
    if (e.code === 'Space') {
      e.preventDefault();
      if (mode === 'edit') startPlay();
      else if (mode === 'playing') pausePlay();
      else if (mode === 'paused') resumePlay();
    } else if (e.key === 'Escape') {
      if (placing) { placing = null; renderPalette(); }
      else { selectedUid = null; renderInspector(); }
    } else if ((e.key === 'Delete' || e.key === 'Backspace') && mode === 'edit') {
      e.preventDefault();
      deleteSelected();
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      undo();
    } else if (e.key.toLowerCase() === 'r' && mode === 'edit') {
      const p = getSelected();
      if (p) {
        pushHistory();
        p.angle += Math.PI / 12;
        saveDraft();
        renderInspector();
      }
    }
  });

  /* ---------------- Themes ---------------- */
  const THEMES = ['bw', 'neon', 'sakura', 'sunset', 'ocean', 'gold'];
  const menuOverlay = document.getElementById('menu-overlay');
  const settingsOverlay = document.getElementById('settings-overlay');
  const themeGrid = document.getElementById('theme-grid');
  const setSoundBtn = document.getElementById('set-sound');
  let menuOpen = true;

  function applyTheme(name) {
    if (!THEMES.includes(name)) name = 'bw';
    document.body.dataset.theme = name;
    try { localStorage.setItem('nm_theme', name); } catch (e) {}
    if (themeGrid) {
      themeGrid.querySelectorAll('.theme-chip').forEach((c) => {
        c.classList.toggle('active', c.dataset.theme === name);
      });
    }
  }

  function setMenu(open) {
    menuOpen = open;
    if (menuOverlay) menuOverlay.hidden = !open;
    document.body.classList.toggle('menu-mode', open);
    if (!open) {
      if (settingsOverlay) settingsOverlay.hidden = true;
      demoStop();
    } else {
      demoStart();
    }
  }

  function setSettings(open) {
    if (!settingsOverlay) return;
    settingsOverlay.hidden = !open;
    if (open && menuOverlay) menuOverlay.hidden = true;
    else if (!open && menuOverlay) menuOverlay.hidden = false;
  }

  if (themeGrid) {
    themeGrid.addEventListener('click', (e) => {
      const chip = e.target.closest('.theme-chip');
      if (!chip) return;
      applyTheme(chip.dataset.theme);
      tone(760, 0.07, 'sine', 0.04);
    });
  }

  const playBtn = document.getElementById('btn-menu-play');
  const settingsBtn = document.getElementById('btn-settings');
  const settingsBack = document.getElementById('btn-settings-back');
  const menuBtn = document.getElementById('btn-menu');
  if (playBtn) playBtn.addEventListener('click', () => { tone(660, 0.09, 'triangle', 0.05); setMenu(false); });
  if (settingsBtn) settingsBtn.addEventListener('click', () => setSettings(true));
  if (settingsBack) settingsBack.addEventListener('click', () => setSettings(false));
  if (menuBtn) menuBtn.addEventListener('click', () => { setSettings(false); setMenu(true); });
  if (setSoundBtn) setSoundBtn.addEventListener('click', () => { els.sound.click(); syncSetSound(); });
  function syncSetSound() {
    if (!setSoundBtn) return;
    setSoundBtn.textContent = soundOn ? '🔊 Увімкнено' : '🔇 Вимкнено';
    setSoundBtn.classList.toggle('off', !soundOn);
  }

  /* ---------------- Menu demo: куля сама проходить випадкові рівні ---------------- */
  const menuCanvas = document.getElementById('menu-canvas');
  const mctx = menuCanvas ? menuCanvas.getContext('2d') : null;
  let demo = null;
  let demoRAF = 0;

  function demoPick() {
    const lv = LEVELS[Math.floor(Math.random() * LEVELS.length)];
    const rects = (lv.scenery || [])
      .filter((s) => s.style !== 'decor')
      .map((s) => ({
        x: s.x, y: s.y, w: s.w, h: s.h,
        angle: s.angle || 0,
        style: s.style,
        color: s.style === 'ground' ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.28)'
      }));
    const ball = lv.ball
      ? { x: lv.ball.x, y: lv.ball.y, vx: 3 + Math.random() * 3, vy: 0, r: 18 }
      : { x: 160, y: 120, vx: 4, vy: 0, r: 18 };
    const goal = lv.goal
      ? { x: lv.goal.x, y: lv.goal.y, r: lv.goal.r || 52 }
      : lv.sensor
        ? { x: lv.sensor.x, y: lv.sensor.y, r: 54 }
        : { x: 1120, y: 600, r: 52 };
    return {
      name: lv.name, id: lv.id, ball, goal, rects,
      t: 0, done: 0, trail: [],
      balloons: (lv.balloons || []).map((b) => ({ x: b.x, y: b.y, phase: b.phase || 0, alive: true })),
      popsNeed: lv.popsNeed || 0, popped: 0
    };
  }

  function demoStep(dt) {
    if (!demo) return;
    const d = demo;
    d.t += dt;
    const b = d.ball;
    b.vy += 0.42 * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;

    // зіткнення з прямокутниками (AABB, спрощено)
    d.rects.forEach((r) => {
      if (r.angle) return; // нахилені — кидаємо як є, щоб не гальмувати
      const hw = r.w / 2, hh = r.h / 2;
      const cx = Math.max(r.x - hw, Math.min(b.x, r.x + hw));
      const cy = Math.max(r.y - hh, Math.min(b.y, r.y + hh));
      const dx = b.x - cx, dy = b.y - cy;
      const dist = Math.hypot(dx, dy);
      if (dist < b.r && dist > 0.001) {
        const nx = dx / dist, ny = dy / dist;
        const pen = b.r - dist;
        b.x += nx * pen;
        b.y += ny * pen;
        const vn = b.vx * nx + b.vy * ny;
        if (vn < 0) {
          b.vx -= (1 + 0.32) * vn * nx;
          b.vy -= (1 + 0.32) * vn * ny;
          b.vx *= 0.995;
        }
      } else if (dist <= 0.001) {
        b.y = r.y - hh - b.r;
        b.vy = -Math.abs(b.vy) * 0.32;
      }
    });

    // стіни екрану
    if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx) * 0.6; }
    if (b.x > W - b.r) { b.x = W - b.r; b.vx = -Math.abs(b.vx) * 0.6; }
    if (b.y < b.r) { b.y = b.r; b.vy = Math.abs(b.vy) * 0.5; }

    d.trail.push({ x: b.x, y: b.y, life: 1 });
    if (d.trail.length > 26) d.trail.shift();
    d.trail.forEach((p) => { p.life -= dt * 0.045; });

    // кульки (якщо є)
    d.balloons.forEach((bl) => {
      if (!bl.alive) return;
      bl.y -= 0.35 * dt;
      bl.x += Math.sin((d.t + bl.phase * 40) * 0.03) * 0.5 * dt;
      if (Math.hypot(bl.x - b.x, bl.y - b.y) < b.r + 16) {
        bl.alive = false;
        d.popped++;
        tone(900, 0.05, 'square', 0.03);
      }
      if (bl.y < -30) bl.y = 700;
    });

    // мета
    const reachedGoal = Math.hypot(b.x - d.goal.x, b.y - d.goal.y) < d.goal.r + b.r * 0.5;
    const allPopped = d.popsNeed > 0 && d.popped >= d.popsNeed;
    if ((d.popsNeed > 0 ? allPopped : reachedGoal) && !d.done) {
      d.done = 1;
      tone(880, 0.12, 'sine', 0.05);
    }
    if (d.done) d.done += dt * 0.05;

    const fell = b.y > H + 60;
    if (d.done > 1 || fell || d.t > 15000) demo = demoPick();
  }

  function demoDraw() {
    if (!mctx || !demo) return;
    const d = demo;
    const g = mctx.createLinearGradient(0, 0, 0, 720);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(0,0,0,0.35)');
    mctx.fillStyle = g;
    mctx.fillRect(0, 0, W, H);

    // геометрія рівня
    d.rects.forEach((r) => {
      mctx.save();
      mctx.translate(r.x, r.y);
      mctx.rotate(r.angle || 0);
      mctx.fillStyle = r.color;
      mctx.strokeStyle = 'rgba(255,255,255,0.5)';
      mctx.lineWidth = 2;
      const w = r.w, h = r.h;
      mctx.beginPath();
      mctx.rect(-w / 2, -h / 2, w, h);
      mctx.fill();
      mctx.stroke();
      mctx.restore();
    });

    // кульки
    d.balloons.forEach((bl) => {
      if (!bl.alive) return;
      mctx.strokeStyle = 'rgba(255,255,255,0.75)';
      mctx.lineWidth = 2;
      mctx.beginPath();
      mctx.ellipse(bl.x, bl.y, 15, 18, 0, 0, Math.PI * 2);
      mctx.stroke();
      mctx.beginPath();
      mctx.moveTo(bl.x, bl.y + 18);
      mctx.lineTo(bl.x + Math.sin(d.t * 0.05 + bl.phase) * 6, bl.y + 44);
      mctx.stroke();
    });

    // портал
    const pulse = 1 + Math.sin(d.t * 0.06) * 0.08;
    mctx.save();
    mctx.strokeStyle = d.done ? '#ffffff' : 'rgba(255,255,255,0.85)';
    mctx.lineWidth = 4;
    mctx.shadowColor = '#ffffff';
    mctx.shadowBlur = d.done ? 34 : 18;
    mctx.beginPath();
    mctx.arc(d.goal.x, d.goal.y, d.goal.r * pulse, 0, Math.PI * 2);
    mctx.stroke();
    mctx.setLineDash([10, 12]);
    mctx.lineWidth = 2;
    mctx.beginPath();
    mctx.arc(d.goal.x, d.goal.y, d.goal.r * 0.66 * pulse, 0, Math.PI * 2);
    mctx.stroke();
    mctx.restore();

    // слід
    d.trail.forEach((p, i) => {
      if (p.life <= 0) return;
      mctx.fillStyle = `rgba(255,255,255,${0.05 + p.life * 0.16})`;
      mctx.beginPath();
      mctx.arc(p.x, p.y, 4 + p.life * 7, 0, Math.PI * 2);
      mctx.fill();
    });

    // куля
    const b = d.ball;
    mctx.save();
    mctx.shadowColor = '#ffffff';
    mctx.shadowBlur = 22;
    const bg = mctx.createRadialGradient(b.x - 5, b.y - 6, 2, b.x, b.y, b.r);
    bg.addColorStop(0, '#ffffff');
    bg.addColorStop(1, 'rgba(180,180,180,0.9)');
    mctx.fillStyle = bg;
    mctx.beginPath();
    mctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    mctx.fill();
    mctx.restore();

    // підпис рівня
    mctx.save();
    mctx.globalAlpha = 0.75;
    mctx.fillStyle = 'rgba(255,255,255,0.9)';
    mctx.font = '700 20px "Segoe UI", sans-serif';
    mctx.textAlign = 'center';
    mctx.fillText(`▶ ${d.name}`, W / 2, 690);
    if (d.done) {
      mctx.font = '900 34px "Segoe UI", sans-serif';
      mctx.textAlign = 'center';
      mctx.fillText('★', d.goal.x, d.goal.y - d.goal.r - 18);
    }
    mctx.restore();
  }

  let demoLast = 0;
  function demoLoop(ts) {
    if (!menuOpen || !mctx) return;
    const dt = Math.min(32, ts - (demoLast || ts)) / 16.67;
    demoLast = ts;
    mctx.clearRect(0, 0, W, H);
    demoStep(dt);
    demoDraw();
    demoRAF = requestAnimationFrame(demoLoop);
  }

  function demoStart() {
    if (!mctx || demoRAF) return;
    demo = demoPick();
    demoLast = 0;
    demoRAF = requestAnimationFrame(demoLoop);
  }

  function demoStop() {
    if (demoRAF) cancelAnimationFrame(demoRAF);
    demoRAF = 0;
    demo = null;
  }

  /* ---------------- Boot ---------------- */
  applyTheme((() => { try { return localStorage.getItem('nm_theme') || 'bw'; } catch (e) { return 'bw'; } })());
  syncSetSound();
  loadLevel(0);
  setMenu(true);
  requestAnimationFrame(loop);

  // debug hook (безпечний, використовується автотестами)
  window.__nm = {
    parts: () => parts,
    mode: () => mode,
    ball: () => (ballBody ? { x: Math.round(ballBody.position.x), y: Math.round(ballBody.position.y) } : null),
    level: () => level().id,
    popped: () => poppedCount,
    scored: () => scoredCount,
    balloons: () => balloons.filter((b) => !b.popped).map((b) => ({ x: Math.round(b.x), y: Math.round(b.y) })),
    gloves: () => gloveDefs.map((g) => ({ state: g.state, ext: Math.round(g.ext) })),
    sensor: () => (sensorDef ? { kind: sensorDef.kind, x: sensorDef.x, y: sensorDef.y, r: sensorDef.r || null, w: sensorDef.w || null, h: sensorDef.h || null, scored: sensorDef.scored } : null),
    setBall: (x, y) => {
      if (!ballBody) return false;
      Body.setPosition(ballBody, { x, y });
      Body.setVelocity(ballBody, { x: 0, y: 0 });
      Body.setAngularVelocity(ballBody, 0);
      return true;
    }
  };
})();
