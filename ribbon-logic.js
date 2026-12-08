// Ribbon Rescue 繩索救援 — P1 non-standard length & height (unit 1M1).
// Pure data + scoring helpers. No DOM, no storage.
//
// Every sprite is a cohesive storybook vector illustration under ribbon/assets/.
// The bench renderer uses `img` and the object's `length` in units, never an emoji.

export const SQUAD = {
  rabbit: { id: 'rabbit', zh: '小白兔', en: 'Rabbit', img: 'ribbon/assets/animals/rabbit.svg' },
  dog: { id: 'dog', zh: '小狗', en: 'Dog', img: 'ribbon/assets/animals/dog.svg' },
  parrot: { id: 'parrot', zh: '小鸚鵡', en: 'Parrot', img: 'ribbon/assets/animals/parrot.svg' },
  panda: { id: 'panda', zh: '小熊貓', en: 'Panda', img: 'ribbon/assets/animals/panda.svg' },
  owl: { id: 'owl', zh: '小貓頭鷹', en: 'Owl', img: 'ribbon/assets/animals/owl.svg' },
  sloth: { id: 'sloth', zh: '小樹懶', en: 'Sloth', img: 'ribbon/assets/animals/sloth.svg' },
};

const clip = { id: 'clip', zh: '萬字夾', en: 'Paperclip', img: 'ribbon/assets/units/paperclip.svg' };
const block = { id: 'block', zh: '積木', en: 'Unit block', img: 'ribbon/assets/units/block.svg' };
const eraser = { id: 'eraser', zh: '擦膠', en: 'Eraser', img: 'ribbon/assets/units/eraser.svg' };
const coin = { id: 'coin', zh: '金幣', en: 'Gold coin', img: 'ribbon/assets/units/coin.svg' };

export const STAGES = [
  {
    id: 's1', n: 1, zh: '第一道小溪', en: 'First Stream', axis: 'width',
    rescue: SQUAD.dog, squadBefore: ['rabbit'],
    parts: [{
      axis: 'width', unit: clip, target: 3,
      hint: { zh: '由起點開始，一個接一個，不要留空隙。', en: 'Start at the marker and place the units edge to edge.' },
      recap: { zh: '小溪闊 3 個萬字夾。', en: 'The stream is 3 paperclips wide.' },
      candidates: [
        { id: 'pencil', zh: '鉛筆', en: 'Pencil', img: 'ribbon/assets/items/pencil.svg', length: 2 },
        { id: 'ruler', zh: '直尺', en: 'Ruler', img: 'ribbon/assets/items/ruler.svg', length: 3 },
        { id: 'book', zh: '書本', en: 'Book', img: 'ribbon/assets/items/book-h.svg', length: 5 },
      ],
    }],
  },
  {
    id: 's2', n: 2, zh: '苔蘚崖邊', en: 'Mossy Ledge', axis: 'height',
    rescue: SQUAD.parrot, squadBefore: ['rabbit', 'dog'],
    parts: [{
      axis: 'height', unit: block, target: 4,
      hint: { zh: '由地面線開始，一層一層向上疊。', en: 'Start at the ground line and stack upward.' },
      recap: { zh: '崖高 4 塊積木。', en: 'The cliff is 4 blocks high.' },
      candidates: [
        { id: 'shortRope', zh: '短繩', en: 'Short rope', img: 'ribbon/assets/nature/rope-v.svg', length: 2 },
        { id: 'ladder', zh: '繩梯', en: 'Rope ladder', img: 'ribbon/assets/nature/ladder.svg', length: 4 },
        { id: 'vine', zh: '長藤', en: 'Long vine', img: 'ribbon/assets/nature/vine.svg', length: 6 },
      ],
    }],
  },
  {
    id: 's3', n: 3, zh: '彎彎峽谷', en: 'Winding Canyon', axis: 'width',
    rescue: SQUAD.panda, squadBefore: ['rabbit', 'dog', 'parrot'],
    parts: [{
      axis: 'width', unit: eraser, target: 5,
      hint: { zh: '不要只看顏色；由起點開始數。', en: 'Do not guess by colour; count from the start.' },
      recap: { zh: '峽谷闊 5 塊擦膠。', en: 'The canyon is 5 erasers wide.' },
      candidates: [
        { id: 'shortRope', zh: '彩帶繩', en: 'Ribbon strap', img: 'ribbon/assets/items/ribbon-bridge.svg', length: 3 },
        { id: 'plank', zh: '竹橋', en: 'Bamboo bridge', img: 'ribbon/assets/nature/bamboo.svg', length: 5 },
        { id: 'log', zh: '大樹幹', en: 'Tree log', img: 'ribbon/assets/nature/log.svg', length: 7 },
      ],
    }],
  },
  {
    id: 's4', n: 4, zh: '瀑布崖', en: 'Waterfall Bluff', axis: 'height',
    rescue: SQUAD.owl, squadBefore: ['rabbit', 'dog', 'parrot', 'panda'],
    parts: [{
      axis: 'height', unit: coin, target: 5,
      hint: { zh: '由地面線量到崖頂，金幣要排得直。', en: 'Measure from the ground line to the top ledge; keep the coins straight.' },
      recap: { zh: '瀑布崖高 5 個金幣。', en: 'The waterfall bluff is 5 gold coins high.' },
      candidates: [
        { id: 'step', zh: '石階', en: 'Stone step', img: 'ribbon/assets/nature/step.svg', length: 3 },
        { id: 'ladder', zh: '竹梯', en: 'Bamboo ladder', img: 'ribbon/assets/nature/bamboo-ladder.svg', length: 5 },
        { id: 'vine', zh: '彩虹攀繩', en: 'Rainbow rope', img: 'ribbon/assets/items/ribbon-climb.svg', length: 7 },
      ],
    }],
  },
  {
    id: 's5', n: 5, zh: '哪個單位最合適？', en: 'Which Unit Fits Best?', axis: 'width',
    rescue: SQUAD.sloth, squadBefore: ['rabbit', 'dog', 'parrot', 'panda', 'owl'],
    parts: [{
      axis: 'width',
      unitOptions: [
        { id: 'tinyClip', zh: '小萬字夾', en: 'Tiny clip', img: 'ribbon/assets/units/paperclip.svg' },
        { id: 'longBlock', zh: '長積木', en: 'Long block', img: 'ribbon/assets/units/longblock.svg' },
      ],
      targets: { tinyClip: 12, longBlock: 6 },
      recommendedUnit: 'longBlock',
      hint: { zh: '寬闊的峽谷用長積木，數起來快得多。', en: 'A long block is quicker for a wide canyon.' },
      recap: { zh: '峽谷闊 6 塊長積木（或 12 個小萬字夾）。', en: 'The canyon is 6 long blocks (or 12 tiny clips) wide.' },
      candidates: [
        { id: 'plank3', zh: '大蠟筆', en: 'Giant crayon', img: 'ribbon/assets/items/crayon.svg', lengths: { tinyClip: 6, longBlock: 3 } },
        { id: 'plank6', zh: '小木橋', en: 'Wooden bridge', img: 'ribbon/assets/nature/arch-bridge.svg', lengths: { tinyClip: 12, longBlock: 6 } },
        { id: 'log9', zh: '獨木舟', en: 'Canoe', img: 'ribbon/assets/items/canoe.svg', lengths: { tinyClip: 18, longBlock: 9 } },
      ],
    }],
  },
  {
    id: 's6', n: 6, zh: '山頂大橋', en: 'Summit Bridge', axis: 'height',
    rescue: null, squadBefore: ['rabbit', 'dog', 'parrot', 'panda', 'owl', 'sloth'],
    parts: [
      {
        axis: 'height', unit: block, target: 4,
        hint: { zh: '先量第一段崖：由地面線向上疊。', en: 'Measure the first cliff: stack up from the ground line.' },
        recap: { zh: '第一段崖高 4 塊積木。', en: 'Part 1 is 4 blocks high.' },
        candidates: [
          { id: 'step', zh: '蘑菇梯', en: 'Mushroom stack', img: 'ribbon/assets/nature/mushroom-stack.svg', length: 2 },
          { id: 'ladder', zh: '魔豆藤', en: 'Beanstalk', img: 'ribbon/assets/nature/beanstalk.svg', length: 4 },
          { id: 'vine', zh: '繩梯', en: 'Rope ladder', img: 'ribbon/assets/nature/ladder.svg', length: 6 },
        ],
      },
      {
        axis: 'width', unit: block, target: 5,
        hint: { zh: '再量橋的闊度：由左邊開始，一個接一個。', en: 'Now measure the bridge width: start at the left edge.' },
        recap: { zh: '最後的橋闊 5 塊積木。', en: 'The final bridge is 5 blocks wide.' },
        candidates: [
          { id: 'plank', zh: '畫筆', en: 'Paintbrush', img: 'ribbon/assets/items/paintbrush.svg', length: 3 },
          { id: 'bridge', zh: '彩虹絲帶橋', en: 'Rainbow ribbon', img: 'ribbon/assets/items/rainbow-bridge.svg', length: 5 },
          { id: 'log', zh: '大樹幹', en: 'Tree log', img: 'ribbon/assets/nature/log.svg', length: 7 },
        ],
      },
    ],
  },
];

export const STAGE_COUNT = STAGES.length;

export const PRAISE = ['好棒！', '做得好！', '真聰明！', '你救到牠了！', '太厲害了！', '量得真準！'];
export const RETRY = ['再試一次。', '由起點再數一次。', '不要急，慢慢量。', '差一點點，再試試。'];

export const stageById = (id) => STAGES.find((s) => s.id === id) || null;
export const stageMode = (id) => {
  const stage = stageById(id);
  return stage ? `ribbonS${stage.n}` : null;
};
export const stageParts = (stage) => stage.parts || [];
export const partUnits = (part) => part.unitOptions || [part.unit];
export const targetFor = (part, unitId) => (part.targets ? part.targets[unitId] : part.target);
export const lengthFor = (candidate, unitId) => (candidate.lengths ? candidate.lengths[unitId] : candidate.length);

/** Compare a placed length with the target. diff > 0 means too short. */
export function fitOf(target, length) {
  const diff = target - length;
  return { exact: diff === 0, short: diff > 0, long: diff < 0, diff };
}
export const measureFeedback = (target, placed) => fitOf(target, placed);

export function starsFor({ exact, hints = 0, retries = 0 }) {
  if (!exact) return 0;
  if (hints === 0 && retries === 0) return 3;
  if (hints + retries <= 2) return 2;
  return 1;
}

export function emptyProgress() { return { stars: {}, plays: 0 }; }

export const stageStars = (progress, id) => (progress && progress.stars && progress.stars[id]) || 0;
export const totalStars = (progress) => STAGES.reduce((sum, s) => sum + stageStars(progress, s.id), 0);

export function isStageOpen(progress, id, unlock, testMode) {
  if (testMode) return true;
  if (!unlock) return false;
  const i = STAGES.findIndex((s) => s.id === id);
  if (i < 0) return false;
  return i === 0 || stageStars(progress, STAGES[i - 1].id) >= 1;
}

/** Record a finished stage. Keeps the best stars and counts one more play. */
export function recordResult(progress, id, stars) {
  const base = progress || emptyProgress();
  const prev = stageStars(base, id);
  return { stars: { ...base.stars, [id]: Math.max(prev, stars) }, plays: (base.plays || 0) + 1 };
}

export function mergeProgress(a, b) {
  if (!a && !b) return emptyProgress();
  const x = a || emptyProgress();
  const y = b || emptyProgress();
  const stars = { ...(x.stars || {}) };
  for (const [id, v] of Object.entries(y.stars || {})) stars[id] = Math.max(stars[id] || 0, v);
  return { stars, plays: Math.max(x.plays || 0, y.plays || 0) };
}

// ---------------------------------------------------------------- Rush Mode (Unit 1M1 fluency)
// Unlocked after clearing Stage 6 (or in test mode). Cycles evenly through all 6 textbook concepts.

export const RUSH_KINDS = ['attr', 'heights', 'order', 'middleman', 'distance', 'units'];

export function isRushOpen(progress, unlock, testMode) {
  if (testMode) return true;
  if (!unlock) return false;
  return stageStars(progress, 's6') >= 1;
}

/** Deterministic Mulberry32 PRNG for reproducible Rush decks. */
export function makeRng(seed = 1) {
  let s = (Number(seed) || 1) >>> 0;
  return () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick(rng, arr) { return arr[Math.floor(rng() * arr.length)]; }
function shuffleWith(rng, arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Evenly distributes the 6 question types in balanced 6-card cycles (each cycle has 1 of every type)
 * while avoiding back-to-back repeats across cycle boundaries.
 */
export function rushKindFor(seed, index) {
  const block = Math.floor(index / RUSH_KINDS.length);
  const pos = index % RUSH_KINDS.length;
  let lastOfPrev = null;
  if (block > 0) {
    const prevRng = makeRng((seed * 7919 + (block - 1) * 104729) >>> 0);
    const prevDeck = shuffleWith(prevRng, RUSH_KINDS);
    lastOfPrev = prevDeck[RUSH_KINDS.length - 1];
  }
  const rng = makeRng((seed * 7919 + block * 104729) >>> 0);
  const deck = shuffleWith(rng, RUSH_KINDS);
  if (lastOfPrev && deck[0] === lastOfPrev) {
    [deck[0], deck[1]] = [deck[1], deck[0]];
  }
  return deck[pos];
}

const ATTR_PAIRS = [
  {
    key: 'thick_thin',
    hiWord: { zh: '厚', en: 'thicker' }, loWord: { zh: '薄', en: 'thinner' },
    items: [
      { hi: { zh: '粉紅行李箱', en: 'Pink suitcase', img: 'ribbon/assets/rush/suitcase-thick.svg' },
        lo: { zh: '藍色行李箱', en: 'Blue suitcase', img: 'ribbon/assets/rush/suitcase-thin.svg' } },
      { hi: { zh: '厚書本', en: 'Thick book', img: 'ribbon/assets/rush/book-thick.svg' },
        lo: { zh: '薄書本', en: 'Thin book', img: 'ribbon/assets/rush/book-thin.svg' } },
    ],
  },
  {
    key: 'wide_narrow',
    hiWord: { zh: '闊', en: 'wider' }, loWord: { zh: '窄', en: 'narrower' },
    items: [
      { hi: { zh: '紫色梳化', en: 'Purple sofa', img: 'ribbon/assets/rush/sofa-wide.svg' },
        lo: { zh: '橙色單人椅', en: 'Orange chair', img: 'ribbon/assets/rush/chair-narrow.svg' } },
      { hi: { zh: '長木橋', en: 'Wide plank', img: 'ribbon/assets/nature/plank.svg' },
        lo: { zh: '小積木', en: 'Narrow block', img: 'ribbon/assets/units/block.svg' } },
    ],
  },
  {
    key: 'tall_short',
    hiWord: { zh: '高', en: 'taller' }, loWord: { zh: '矮', en: 'shorter' },
    items: [
      { hi: { zh: '白色籃球架', en: 'White hoop', img: 'ribbon/assets/rush/hoop-tall.svg' },
        lo: { zh: '黑色籃球架', en: 'Black hoop', img: 'ribbon/assets/rush/hoop-short.svg' } },
      { hi: { zh: '高仙人掌', en: 'Tall cactus', img: 'ribbon/assets/rush/cactus-tall.svg' },
        lo: { zh: '矮仙人掌', en: 'Short cactus', img: 'ribbon/assets/rush/cactus-short.svg' } },
    ],
  },
  {
    key: 'long_short',
    hiWord: { zh: '長', en: 'longer' }, loWord: { zh: '短', en: 'shorter' },
    items: [
      { hi: { zh: '綠色剪刀', en: 'Green scissors', img: 'ribbon/assets/rush/scissors-long.svg' },
        lo: { zh: '粉紅剪刀', en: 'Pink scissors', img: 'ribbon/assets/rush/scissors-short.svg' } },
      { hi: { zh: '樹幹', en: 'Tree log', img: 'ribbon/assets/nature/log.svg' },
        lo: { zh: '蠟筆', en: 'Crayon', img: 'ribbon/assets/items/crayon.svg' } },
    ],
  },
];

const CACTUS_POOL = [
  { id: 'short', h: 1, img: 'ribbon/assets/rush/cactus-short.svg', zh: '小圓球', en: 'Round' },
  { id: 'med1', h: 2, img: 'ribbon/assets/rush/cactus-med1.svg', zh: '雙手仙人掌', en: 'Twin-arm' },
  { id: 'med2', h: 2, img: 'ribbon/assets/rush/cactus-med2.svg', zh: '笑臉仙人掌', en: 'Smiley' },
  { id: 'tall', h: 3, img: 'ribbon/assets/rush/cactus-tall.svg', zh: '高花仙人掌', en: 'Blossom' },
];

const ORDER_SETS = [
  [
    { id: 'mop', zh: '長地拖', en: 'Mop', img: 'ribbon/assets/rush/mop.svg', len: 3 },
    { id: 'squeegee', zh: '水刮', en: 'Squeegee', img: 'ribbon/assets/rush/squeegee.svg', len: 2 },
    { id: 'broom', zh: '小掃把', en: 'Broom', img: 'ribbon/assets/rush/broom.svg', len: 1 },
  ],
  [
    { id: 'log', zh: '大樹幹', en: 'Tree log', img: 'ribbon/assets/nature/log.svg', len: 3 },
    { id: 'bamboo', zh: '竹橋', en: 'Bamboo', img: 'ribbon/assets/nature/bamboo.svg', len: 2 },
    { id: 'crayon', zh: '蠟筆', en: 'Crayon', img: 'ribbon/assets/items/crayon.svg', len: 1 },
  ],
  [
    { id: 'canoe', zh: '獨木舟', en: 'Canoe', img: 'ribbon/assets/items/canoe.svg', len: 3 },
    { id: 'ruler', zh: '直尺', en: 'Ruler', img: 'ribbon/assets/items/ruler.svg', len: 2 },
    { id: 'pencil', zh: '鉛筆', en: 'Pencil', img: 'ribbon/assets/items/pencil.svg', len: 1 },
  ],
];

const BEANBAGS = [
  { id: 'red', zh: '紅色豆袋', en: 'Red bag', img: 'ribbon/assets/rush/beanbag-red.svg', kidZh: '心悅', kidEn: 'Sum Yuet' },
  { id: 'green', zh: '綠色豆袋', en: 'Green bag', img: 'ribbon/assets/rush/beanbag-green.svg', kidZh: '可晴', kidEn: 'Ho Ching' },
  { id: 'yellow', zh: '黃色豆袋', en: 'Yellow bag', img: 'ribbon/assets/rush/beanbag-yellow.svg', kidZh: '子賢', kidEn: 'Tsz Yin' },
  { id: 'blue', zh: '藍色豆袋', en: 'Blue bag', img: 'ribbon/assets/rush/beanbag-blue.svg', kidZh: '安琪', kidEn: 'Angel' },
];

export function genRushQuestion(seed = 1, index = 0) {
  const kind = rushKindFor(seed, index);
  const rng = makeRng((seed * 131071 + index * 9973) >>> 0);

  if (kind === 'attr') {
    const group = pick(rng, ATTR_PAIRS);
    const pair = pick(rng, group.items);
    const askHiFirst = rng() < 0.5;
    const swapDisplay = rng() < 0.5;
    const left = swapDisplay ? pair.lo : pair.hi;
    const right = swapDisplay ? pair.hi : pair.lo;
    const subj = askHiFirst ? pair.hi : pair.lo;
    const other = askHiFirst ? pair.lo : pair.hi;
    const ans = askHiFirst ? 'hi' : 'lo';
    return {
      kind: 'attr',
      confusionKey: group.key,
      left, right, subj, other,
      prompt: {
        zh: `${subj.zh} 比 ${other.zh} 更 ______。`,
        en: `${subj.en} is ______ than ${other.en}.`,
      },
      options: [
        { id: 'hi', zh: group.hiWord.zh, en: group.hiWord.en },
        { id: 'lo', zh: group.loWord.zh, en: group.loWord.en },
      ],
      answer: ans,
    };
  }

  if (kind === 'heights') {
    const letters = ['A', 'B', 'C', 'D'];
    const pots = shuffleWith(rng, CACTUS_POOL).map((p, i) => ({ ...p, letter: letters[i] }));
    const mode = pick(rng, ['tallest', 'shortest', 'same']);
    const tallest = pots.find((p) => p.h === 3).letter;
    const shortest = pots.find((p) => p.h === 1).letter;
    const samePair = pots.filter((p) => p.h === 2).map((p) => p.letter).sort();
    const prompt = mode === 'tallest'
      ? { zh: '哪一盆仙人掌最高？', en: 'Which cactus pot is the tallest?' }
      : mode === 'shortest'
        ? { zh: '哪一盆仙人掌最矮？', en: 'Which cactus pot is the shortest?' }
        : { zh: '哪兩盆仙人掌一樣高？（選 2 盆）', en: 'Which two pots are the SAME height? (Pick 2)' };
    return {
      kind: 'heights',
      confusionKey: 'heights',
      mode,
      pots,
      pickCount: mode === 'same' ? 2 : 1,
      prompt,
      answer: mode === 'same' ? samePair : mode === 'tallest' ? tallest : shortest,
    };
  }

  if (kind === 'order') {
    const set = pick(rng, ORDER_SETS);
    const items = shuffleWith(rng, set).map((it, i) => ({ ...it, label: ['A', 'B', 'C'][i] }));
    const dir = rng() < 0.55 ? 'desc' : 'asc';
    const sorted = items.slice().sort((a, b) => dir === 'desc' ? b.len - a.len : a.len - b.len);
    return {
      kind: 'order',
      confusionKey: 'order',
      dir,
      items,
      splitBridge: index >= 4 && rng() < 0.5,
      prompt: dir === 'desc'
        ? { zh: '把三件物件「由長至短」順序點出來！', en: 'Tap the 3 items from LONGEST to SHORTEST!' }
        : { zh: '把三件物件「由短至長」順序點出來！', en: 'Tap the 3 items from SHORTEST to LONGEST!' },
      answer: sorted.map((it) => it.label),
    };
  }

  if (kind === 'middleman') {
    const usePlanes = rng() < 0.6;
    const longItem = usePlanes
      ? { id: 'long', zh: '粉紅飛機', en: 'Pink plane', img: 'ribbon/assets/rush/plane-pink.svg' }
      : { id: 'long', zh: '紫色車', en: 'Purple car', img: 'ribbon/assets/rush/car-purple.svg' };
    const midItem = usePlanes
      ? { id: 'mid', zh: '星星禮物盒', en: 'Star box', img: 'ribbon/assets/rush/giftbox.svg' }
      : { id: 'mid', zh: '竹橋', en: 'Bamboo', img: 'ribbon/assets/nature/bamboo.svg' };
    const shortItem = usePlanes
      ? { id: 'short', zh: '綠色飛機', en: 'Green plane', img: 'ribbon/assets/rush/plane-green.svg' }
      : { id: 'short', zh: '紅車仔', en: 'Red car', img: 'ribbon/assets/rush/car-red.svg' };

    const askLongest = rng() < 0.5;
    const swapClues = rng() < 0.5;
    const clueLong = { a: longItem, b: midItem, relZh: '長', relEn: 'longer' };
    const clueShort = { a: shortItem, b: midItem, relZh: '短', relEn: 'shorter' };
    const clues = swapClues ? [clueShort, clueLong] : [clueLong, clueShort];

    if (askLongest) {
      const target = rng() < 0.5 ? 'long' : 'short';
      return {
        kind: 'middleman',
        confusionKey: 'middleman',
        clues,
        longItem, midItem, shortItem,
        prompt: target === 'long'
          ? { zh: '看看中間人線索：哪一件最長？', en: 'Look at the middleman clues: which is LONGEST?' }
          : { zh: '看看中間人線索：哪一件最短？', en: 'Look at the middleman clues: which is SHORTEST?' },
        options: shuffleWith(rng, [
          { id: 'long', zh: longItem.zh, en: longItem.en, img: longItem.img },
          { id: 'short', zh: shortItem.zh, en: shortItem.en, img: shortItem.img },
          { id: 'mid', zh: midItem.zh, en: midItem.en, img: midItem.img },
        ]),
        answer: target,
      };
    }

    const askLongFirst = rng() < 0.5;
    const first = askLongFirst ? longItem : shortItem;
    const second = askLongFirst ? shortItem : longItem;
    return {
      kind: 'middleman',
      confusionKey: 'middleman',
      clues,
      longItem, midItem, shortItem,
      prompt: {
        zh: `${first.zh} 比 ${second.zh} 更 ______？`,
        en: `${first.en} is ______ than ${second.en}?`,
      },
      options: [
        { id: 'longer', zh: '長', en: 'Longer' },
        { id: 'shorter', zh: '短', en: 'Shorter' },
      ],
      answer: askLongFirst ? 'longer' : 'shorter',
    };
  }

  if (kind === 'distance') {
    const mode = rng() < 0.45 ? 'toys' : 'beanbag';
    if (mode === 'toys') {
      const nearDog = rng() < 0.5;
      const dog = { id: 'dog', zh: '小狗', en: 'Puppy', img: 'ribbon/assets/animals/dog.svg', dist: nearDog ? 1 : 3 };
      const robot = { id: 'robot', zh: '機械人', en: 'Robot', img: 'ribbon/assets/rush/robot-toy.svg', dist: nearDog ? 3 : 1 };
      const bear = { id: 'bear', zh: '熊熊', en: 'Teddy', img: 'ribbon/assets/rush/teddy.svg' };
      const askNear = rng() < 0.5;
      const swapSides = rng() < 0.5;
      return {
        kind: 'distance',
        mode: 'toys',
        confusionKey: 'near_far',
        bear,
        left: swapSides ? robot : dog,
        right: swapSides ? dog : robot,
        askNear,
        prompt: askNear
          ? { zh: '誰距離熊熊「較近」？', en: 'Who is NEARER to Teddy?' }
          : { zh: '誰距離熊熊「較遠」？', en: 'Who is FARTHER from Teddy?' },
        options: [
          { id: 'dog', zh: '小狗', en: 'Puppy', img: dog.img },
          { id: 'robot', zh: '機械人', en: 'Robot', img: robot.img },
        ],
        answer: askNear ? (nearDog ? 'dog' : 'robot') : (nearDog ? 'robot' : 'dog'),
      };
    }

    // Beanbag throw from 起點 (練習12 Q7)
    const dists = shuffleWith(rng, [1, 2, 3, 4]);
    const bags = BEANBAGS.map((b, i) => ({ ...b, dist: dists[i] }));
    const askType = pick(rng, ['farthest', 'nearest', 'relative']);
    const farthest = bags.find((b) => b.dist === 4);
    const nearest = bags.find((b) => b.dist === 1);
    const secondFar = bags.find((b) => b.dist === 3);
    const secondNear = bags.find((b) => b.dist === 2);

    if (askType === 'relative') {
      return {
        kind: 'distance',
        mode: 'beanbag',
        confusionKey: 'near_far',
        bags,
        clue: {
          zh: `提示：我擲得比「${secondNear.zh}」遠，但比「${farthest.zh}」近！`,
          en: `Clue: Farther than ${secondNear.en}, but nearer than ${farthest.en}!`,
        },
        prompt: { zh: '我擲的是哪一個豆袋？', en: 'Which beanbag did I throw?' },
        answer: secondFar.id,
      };
    }

    return {
      kind: 'distance',
      mode: 'beanbag',
      confusionKey: 'near_far',
      bags,
      prompt: askType === 'farthest'
        ? { zh: '哪一個豆袋距離「起點」最遠？', en: 'Which beanbag is FARTHEST from the start line?' }
        : { zh: '哪一個豆袋距離「起點」最近？', en: 'Which beanbag is NEAREST to the start line?' },
      answer: askType === 'farthest' ? farthest.id : nearest.id,
    };
  }

  // kind === 'units' (單元筆記 p.103 自訂單位 count & difference)
  const redLen = pick(rng, [3, 4, 5, 6]);
  const diff = pick(rng, [1, 2]);
  const purpleLen = rng() < 0.5 ? redLen + diff : Math.max(2, redLen - diff);
  const actualDiff = Math.abs(redLen - purpleLen);
  const askDiff = rng() < 0.6;
  const red = { zh: '紅車仔', en: 'Red car', img: 'ribbon/assets/rush/car-red.svg', count: redLen };
  const purple = { zh: '紫車仔', en: 'Purple car', img: 'ribbon/assets/rush/car-purple.svg', count: purpleLen };

  if (!askDiff) {
    const target = rng() < 0.5 ? red : purple;
    const nums = shuffleWith(rng, [
      target.count,
      target.count + 1,
      Math.max(1, target.count - 1),
    ]);
    return {
      kind: 'units',
      confusionKey: 'units',
      red, purple,
      unitImg: 'ribbon/assets/rush/sticker-smile.svg',
      prompt: {
        zh: `${target.zh} 長約多少張貼紙？`,
        en: `About how many stickers long is the ${target.en}?`,
      },
      options: nums.map((n) => ({ id: String(n), zh: `${n} 張`, en: `${n} stickers` })),
      answer: String(target.count),
    };
  }

  const redShorter = red.count < purple.count;
  const wrongDiff = actualDiff === 1 ? 2 : 1;
  const opts = shuffleWith(rng, [
    { id: `${redShorter ? 'short' : 'long'}-${actualDiff}`,
      zh: `${redShorter ? '短' : '長'}約 ${actualDiff} 張`,
      en: `${actualDiff} ${redShorter ? 'shorter' : 'longer'}` },
    { id: `${redShorter ? 'long' : 'short'}-${actualDiff}`,
      zh: `${redShorter ? '長' : '短'}約 ${actualDiff} 張`,
      en: `${actualDiff} ${redShorter ? 'longer' : 'shorter'}` },
    { id: `${redShorter ? 'short' : 'long'}-${wrongDiff}`,
      zh: `${redShorter ? '短' : '長'}約 ${wrongDiff} 張`,
      en: `${wrongDiff} ${redShorter ? 'shorter' : 'longer'}` },
  ]);
  return {
    kind: 'units',
    confusionKey: 'units',
    red, purple,
    unitImg: 'ribbon/assets/rush/sticker-smile.svg',
    prompt: {
      zh: `${red.zh} 比 ${purple.zh} ______？`,
      en: `${red.en} is ______ than ${purple.en}?`,
    },
    options: opts,
    answer: `${redShorter ? 'short' : 'long'}-${actualDiff}`,
  };
}

export function checkRushAnswer(q, answer) {
  if (!q) return false;
  if (Array.isArray(q.answer)) {
    if (!Array.isArray(answer) || answer.length !== q.answer.length) return false;
    if (q.kind === 'heights') {
      const a = answer.slice().sort();
      const b = q.answer.slice().sort();
      return a.every((v, i) => v === b[i]);
    }
    return q.answer.every((v, i) => answer[i] === v);
  }
  return answer === q.answer;
}
