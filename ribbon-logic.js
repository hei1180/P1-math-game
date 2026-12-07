// Ribbon Rescue 繩索救援 — P1 non-standard length & height (unit 1M1).
// Pure data + scoring helpers. No DOM, no storage.

export const SQUAD = {
  rabbit: { id: 'rabbit', zh: '小白兔', en: 'Rabbit', icon: '🐰' },
  cat: { id: 'cat', zh: '小貓', en: 'Cat', icon: '🐱' },
  fox: { id: 'fox', zh: '小狐狸', en: 'Fox', icon: '🦊' },
  panda: { id: 'panda', zh: '小熊貓', en: 'Panda', icon: '🐼' },
  owl: { id: 'owl', zh: '小貓頭鷹', en: 'Owl', icon: '🦉' },
  capybara: { id: 'capybara', zh: '水豚', en: 'Capybara', icon: '🦫' },
};

const clip = { id: 'clip', zh: '萬字夾', en: 'Paperclip', icon: '📎' };
const block = { id: 'block', zh: '積木', en: 'Unit block', icon: '🟫' };
const eraser = { id: 'eraser', zh: '擦膠', en: 'Eraser', icon: '🩹' };
const smiley = { id: 'smiley', zh: '笑臉貼紙', en: 'Smiley token', icon: '😊' };

export const STAGES = [
  {
    id: 's1', n: 1, zh: '第一道小溪', en: 'First Stream', axis: 'width',
    rescue: SQUAD.cat, squadBefore: ['rabbit'],
    parts: [{
      axis: 'width', unit: clip, target: 3,
      hint: { zh: '由起點開始，一個接一個，不要留空隙。', en: 'Start at the marker and place the units edge to edge.' },
      recap: { zh: '小溪闊 3 個萬字夾。', en: 'The stream is 3 paperclips wide.' },
      candidates: [
        { id: 'pencil', zh: '鉛筆', en: 'Pencil', icon: '✏️', length: 2 },
        { id: 'ruler', zh: '直尺', en: 'Ruler', icon: '📏', length: 3 },
        { id: 'book', zh: '書本', en: 'Book', icon: '📕', length: 5 },
      ],
    }],
  },
  {
    id: 's2', n: 2, zh: '苔蘚崖邊', en: 'Mossy Ledge', axis: 'height',
    rescue: SQUAD.fox, squadBefore: ['rabbit', 'cat'],
    parts: [{
      axis: 'height', unit: block, target: 4,
      hint: { zh: '由地面線開始，一層一層向上疊。', en: 'Start at the ground line and stack upward.' },
      recap: { zh: '崖高 4 塊積木。', en: 'The cliff is 4 blocks high.' },
      candidates: [
        { id: 'branch', zh: '短樹枝', en: 'Short branch', icon: '🌿', length: 2 },
        { id: 'bamboo', zh: '竹竿', en: 'Bamboo pole', icon: '🎋', length: 4 },
        { id: 'reed', zh: '長蘆葦', en: 'Tall reed', icon: '🌾', length: 6 },
      ],
    }],
  },
  {
    id: 's3', n: 3, zh: '彎彎峽谷', en: 'Winding Canyon', axis: 'width',
    rescue: SQUAD.panda, squadBefore: ['rabbit', 'cat', 'fox'],
    parts: [{
      axis: 'width', unit: eraser, target: 5,
      hint: { zh: '不要只看顏色；由起點開始數。', en: 'Do not guess by colour; count from the start.' },
      recap: { zh: '峽谷闊 5 塊擦膠。', en: 'The canyon is 5 erasers wide.' },
      candidates: [
        { id: 'ribbon', zh: '短絲帶', en: 'Short ribbon', icon: '🎀', length: 3 },
        { id: 'plank', zh: '中木板', en: 'Medium plank', icon: '🪵', length: 5 },
        { id: 'log', zh: '長木柱', en: 'Long log', icon: '🪵', length: 7 },
      ],
    }],
  },
  {
    id: 's4', n: 4, zh: '瀑布崖', en: 'Waterfall Bluff', axis: 'height',
    rescue: SQUAD.owl, squadBefore: ['rabbit', 'cat', 'fox', 'panda'],
    parts: [{
      axis: 'height', unit: smiley, target: 5,
      hint: { zh: '由地面線量到崖頂，貼紙要貼得直。', en: 'Measure from the ground line to the top ledge; keep the tokens straight.' },
      recap: { zh: '瀑布崖高 5 張笑臉貼紙。', en: 'The waterfall bluff is 5 smiley tokens high.' },
      candidates: [
        { id: 'step', zh: '低石階', en: 'Low step', icon: '🪨', length: 3 },
        { id: 'ladder', zh: '繩梯', en: 'Rope ladder', icon: '🪜', length: 5 },
        { id: 'vine', zh: '長藤', en: 'High vine', icon: '🌿', length: 7 },
      ],
    }],
  },
  {
    id: 's5', n: 5, zh: '哪個單位最合適？', en: 'Which Unit Fits Best?', axis: 'width',
    rescue: SQUAD.capybara, squadBefore: ['rabbit', 'cat', 'fox', 'panda', 'owl'],
    parts: [{
      axis: 'width',
      unitOptions: [
        { id: 'tinyClip', zh: '小萬字夾', en: 'Tiny clip', icon: '📎' },
        { id: 'longBlock', zh: '長積木', en: 'Long block', icon: '🟫' },
      ],
      targets: { tinyClip: 12, longBlock: 6 },
      recommendedUnit: 'longBlock',
      hint: { zh: '寬闊的峽谷用長積木，數起來快得多。', en: 'A long block is quicker for a wide canyon.' },
      recap: { zh: '峽谷闊 6 塊長積木（或 12 個小萬字夾）。', en: 'The canyon is 6 long blocks (or 12 tiny clips) wide.' },
      candidates: [
        { id: 'plank3', zh: '3 塊木板', en: '3-block plank', icon: '🪵', lengths: { tinyClip: 6, longBlock: 3 } },
        { id: 'plank6', zh: '6 塊木板', en: '6-block plank', icon: '🪵', lengths: { tinyClip: 12, longBlock: 6 } },
        { id: 'log9', zh: '9 塊木柱', en: '9-block log', icon: '🪵', lengths: { tinyClip: 18, longBlock: 9 } },
      ],
    }],
  },
  {
    id: 's6', n: 6, zh: '山頂大橋', en: 'Summit Bridge', axis: 'height',
    rescue: null, squadBefore: ['rabbit', 'cat', 'fox', 'panda', 'owl', 'capybara'],
    parts: [
      {
        axis: 'height', unit: block, target: 4,
        hint: { zh: '先量第一段崖：由地面線向上疊。', en: 'Measure the first cliff: stack up from the ground line.' },
        recap: { zh: '第一段崖高 4 塊積木。', en: 'Part 1 is 4 blocks high.' },
        candidates: [
          { id: 'step', zh: '低石階', en: 'Low step', icon: '🪨', length: 2 },
          { id: 'ladder', zh: '繩梯', en: 'Rope ladder', icon: '🪜', length: 4 },
          { id: 'vine', zh: '長藤', en: 'High vine', icon: '🌿', length: 6 },
        ],
      },
      {
        axis: 'width', unit: block, target: 5,
        hint: { zh: '再量橋的闊度：由左邊開始，一個接一個。', en: 'Now measure the bridge width: start at the left edge.' },
        recap: { zh: '最後的橋闊 5 塊積木。', en: 'The final bridge is 5 blocks wide.' },
        candidates: [
          { id: 'plank', zh: '木板', en: 'Plank', icon: '🪵', length: 3 },
          { id: 'bridge', zh: '小橋', en: 'Little bridge', icon: '🪵', length: 5 },
          { id: 'log', zh: '長木柱', en: 'Long log', icon: '🪵', length: 7 },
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
