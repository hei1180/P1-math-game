// Ribbon Rescue 繩索救援 — P1 1M1 length & height with non-standard units.
//
// Six storybook stages. Every stage: measure the gap/cliff with one unit, measure three candidate
// objects with the same unit, pick the exact fit, and the whole rescued squad crosses together.
// Pure rules live in ../ribbon-logic.js; this file is the storybook renderer + tactile game loop.
import {
  signIn, onUser, player, settings, session, enterTestMode, mountTeacherModal, logAttempt,
  initAudio, resetEngine, startTimer, stopTimer, endFever, registerHit, saveScore,
  showRankPopup, renderLeaderboard, engine, sharedSound, spawnParticle,
} from '../shared.js?v=202612090012';
import {
  STAGES, STAGE_COUNT, SQUAD, stageById, stageMode, stageParts, partUnits,
  targetFor, lengthFor, fitOf, measureFeedback, starsFor, emptyProgress, stageStars, totalStars,
  isStageOpen, recordResult, isRushOpen, genRushQuestion, checkRushAnswer,
} from '../ribbon-logic.js?v=202612090012';
import { loadProgress, saveProgress } from '../ribbon-progress.js?v=202612090012';
import { audio } from './audio.js?v=202612090012';

const $ = (id) => document.getElementById(id);
const app = () => $('app');
const params = new URLSearchParams(location.search);
const MAX_EXTRA = 4;

const state = {
  progress: null,
  screen: 'map',          // map | stage | clear
  stageId: null,
  partIndex: 0,
  phase: 'measure',       // measure | choose | traverse
  placed: 0,
  measured: {},
  candidateOrder: [],
  selectedUnit: null,
  selectedCandidate: null,
  hints: 0,
  retries: 0,
  streak: 0,
  feedback: null,
  hintOn: false,
  busy: false,
  lang: 'zh',
  startedAt: 0,
  lastClear: null,
  justRescued: null,
  rush: null,
};
const spoken = new Set();

// ---------------------------------------------------------------- tiny DOM & SVG icon helpers
function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k === 'style' && typeof v === 'object') {
      for (const [p, val] of Object.entries(v)) {
        if (p.startsWith('--')) el.style.setProperty(p, val);
        else el.style[p] = val;
      }
    } else if (k === 'disabled') el.disabled = !!v;
    else if (k === 'checked') el.checked = !!v;
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat(Infinity)) {
    if (kid == null || kid === false) continue;
    el.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
  }
  return el;
}

const ICONS = {
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>',
  star: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.4l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.2l-5.8 3.1 1.1-6.5-4.7-4.6 6.5-.9z"/></svg>',
  lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="3"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>',
  bulb: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.7.5 1 1.2 1.1 2.1h4.8c.1-.9.4-1.6 1.1-2.1A6 6 0 0 0 12 3z"/></svg>',
  undo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 13l4 4L19 7"/></svg>',
  replay: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>',
  map: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2V6z"/><path d="M9 4v14M15 6v14"/></svg>',
  next: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>',
  swap: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M7 16V4m0 0L3 8m4-4l4 4M17 8v12m0 0l4-4m-4 4l-4-4"/></svg>',
};
const uiIcon = (name, cls = '') => h('span', { class: `rr-ui-ico ${cls}`.trim(), html: ICONS[name] || '', 'aria-hidden': 'true' });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const t = (zh, en) => state.lang === 'zh' ? zh : en;
const axisZh = (a) => a === 'width' ? '闊度' : '高度';
const axisEn = (a) => a === 'width' ? 'width' : 'height';
const unitName = (u) => state.lang === 'zh' ? u.zh : u.en;
const ASSET_V = '202612090012';
const assetUrl = (src) => src && !src.includes('?') ? `${src}?v=${ASSET_V}` : src;
const imgEl = (src, cls = '', alt = '') => h('img', { src: assetUrl(src), class: cls, alt, draggable: 'false' });
const animalEl = (a, cls = '') => h('span', { class: `rr-animal ${cls}`.trim() }, imgEl(a.img, 'rr-animal-img', a.en));
const unitEl = (u, cls = '') => imgEl(u.img, `rr-unit-img rr-u-${u.id} ${cls}`.trim(), unitName(u));
const testMode = () => !!session.testMode;
const unlock = () => !!settings.ribbonUnlock;
const stageOpen = (st) => isStageOpen(state.progress, st.id, unlock(), testMode());

function sayOnce(key, text) {
  if (!text || spoken.has(key)) return;
  spoken.add(key);
  audio.say(text, state.lang === 'zh' ? 'zh-HK' : 'en-US');
}

// ---------------------------------------------------------------- progress / squad
function squadNow(p = state.progress) {
  const ids = new Set(['rabbit']);
  for (const st of STAGES) {
    if (st.rescue && stageStars(p, st.id) >= 1) ids.add(st.rescue.id);
  }
  return [...ids].map((id) => SQUAD[id]);
}
function squadIdsNow(p = state.progress) {
  return new Set(squadNow(p).map((a) => a.id));
}
function squadAfter(stage) {
  const ids = [...stage.squadBefore];
  if (stage.rescue) ids.push(stage.rescue.id);
  return ids.map((id) => SQUAD[id]);
}
function nextStage(stage) {
  const i = STAGES.findIndex((s) => s.id === stage.id);
  return i >= 0 ? STAGES[i + 1] || null : null;
}

// ---------------------------------------------------------------- boot / map
function setChrome() {
  $('muteBtn').textContent = audio.muted ? '🔇' : '🔊';
  $('langBtn').textContent = state.lang === 'zh' ? 'EN' : '繁';
  document.querySelectorAll('.test-badge').forEach((el) => el.classList.toggle('hidden', !testMode()));
  document.documentElement.classList.toggle('less-motion', !!settings.lessMotion);
}

function startGame() {
  $('loginScreen').classList.add('hidden');
  $('gameScreen').classList.remove('hidden');
  setChrome();
  sharedSound.on = false; // Ribbon uses its own gentle marimba synth
  audio.lang = state.lang === 'zh' ? 'zh-HK' : 'en-US';
  const jump = params.get('stage');
  if (params.has('rush') && testMode()) { startRush(); return; }
  if (jump && testMode()) {
    const id = /^s?\d$/.test(jump) ? 's' + jump.replace('s', '') : jump;
    if (stageById(id)) { startStage(id); return; }
  }
  showMap();
}

function showMap() {
  abortRush();
  state.screen = 'map';
  state.stageId = null;
  state.busy = false;
  state.lastClear = null;
  audio.stop();
  document.querySelectorAll('.rr-modal').forEach((m) => m.remove());
  const p = state.progress || emptyProgress();
  const owned = squadIdsNow(p);
  const rescuedCount = Math.max(0, owned.size - 1);
  const earnedStars = totalStars(p);
  const maxStars = STAGE_COUNT * 3;
  const pct = Math.round((earnedStars / maxStars) * 100);
  const allOpen = unlock() || testMode();
  const rushOpen = isRushOpen(p, unlock(), testMode());
  const rushBest = player.highScores?.ribbonRush || 0;
  const firstOpen = STAGES.find((s) => stageOpen(s) && stageStars(p, s.id) === 0);
  const allDone = earnedStars === maxStars;

  const justRescued = state.justRescued;
  state.justRescued = null;

  const roster = Object.values(SQUAD).map((a) => {
    const has = owned.has(a.id);
    const isNew = has && justRescued === a.id;
    return h('div', { class: `rr-roster-slot${has ? ' owned' : ' mystery'}${isNew ? ' just-rescued' : ''}`, title: has ? t(a.zh, a.en) : '?' },
      animalEl(a, has ? (isNew ? 'cheer' : '') : 'silhouette'),
      !has ? h('span', { class: 'rr-roster-q' }, '?') : null,
      isNew ? h('span', { class: 'rr-roster-new' }, 'NEW!') : null);
  });

  const map = h('div', { class: 'rr-map' },
    h('header', { class: 'rr-map-head' },
      h('a', { class: 'rr-back', href: 'index.html', 'aria-label': '返回 Back' }, uiIcon('back')),
      imgEl('ribbon/assets/world/ribbon-bow.svg', 'rr-brand-bow', ''),
      h('div', { class: 'rr-map-title' }, 'Ribbon Rescue', h('small', {}, t('繩索救援 · 長度和距離', 'Length & distance'))),
      h('div', { class: 'rr-total' }, uiIcon('star', 'rr-ico-gold'), h('b', {}, earnedStars), `/${maxStars}`)),

    h('section', { class: 'rr-hero' },
      imgEl('ribbon/assets/world/cloud.svg', 'rr-hero-cloud rr-cloud-1', ''),
      imgEl('ribbon/assets/world/cloud.svg', 'rr-hero-cloud rr-cloud-2', ''),
      imgEl('ribbon/assets/world/bush-flowers.svg', 'rr-hero-bush', ''),
      h('div', { class: 'rr-hero-copy' },
        h('h2', {}, allDone ? t('森林小隊全員集合！', 'Whole Forest Squad Rescued!') : t('量一量，救出森林朋友！', 'Measure the gap. Rescue a friend!')),
        h('p', {}, allDone ? t('你太厲害了，所有朋友都安全回家！', 'Amazing job! Every forest friend is safe!') : t('用同一個單位由起點排到終點，選出剛剛好的一件！', 'Line up one unit from start to end, then pick the exact fit!')),
        h('div', { class: 'rr-prog-wrap' },
          h('div', { class: 'rr-prog-bar' }, h('div', { class: 'rr-prog-fill', style: { width: `${pct}%` } })),
          h('span', { class: 'rr-prog-label' }, t(`已救 ${rescuedCount}/5 位朋友`, `${rescuedCount}/5 friends rescued`)))),
      h('div', { class: 'rr-squad-strip' }, roster)),

    !allOpen ? h('div', { class: 'rr-map-locknote' }, uiIcon('lock'), ' ', t('老師未開放。請老師在設定中開放遊戲。', 'Your teacher has not opened this game yet.')) : null,

    h('div', { class: 'rr-trail' }, STAGES.map((st) => stageNode(st, p, firstOpen && firstOpen.id === st.id))),

    h('section', { class: `rr-rush-banner${rushOpen ? '' : ' locked'}` },
      h('div', { class: 'rr-rush-badge' }, rushOpen ? '⚡' : uiIcon('lock')),
      h('div', { class: 'rr-rush-copy' },
        h('h3', {}, t('森林量度快手 Rush', 'Forest Measure Rush'),
          rushBest ? h('span', { class: 'rr-rush-best' }, `🏆 ${rushBest}`) : null),
        h('p', {}, rushOpen
          ? t('限時挑戰！涵蓋厚薄、闊窄、高矮、長短、中間人、距離與自訂單位！', 'Timed challenge! Thick/thin, wide/narrow, heights, order, middleman, distance & units!')
          : t('完成第 6 關「山頂大橋」即可解鎖快手模式！', 'Clear Stage 6 (Summit Bridge) to unlock Rush Mode!'))),
      h('div', { class: 'rr-rush-actions' },
        h('button', {
          class: 'rr-btn rr-btn-primary',
          disabled: !rushOpen,
          onclick: rushOpen ? startRush : null,
        }, rushOpen ? t('⚡ 開始快手', '⚡ Play Rush') : t('🔒 未解鎖', '🔒 Locked')),
        h('button', {
          class: 'rr-btn rr-btn-ghost rr-btn-sm',
          onclick: showRushLeaderboard,
        }, '🏆 ', t('排行榜', 'Ranks')))),

    h('section', { class: 'rr-howto' },
      h('h3', {}, t('小探險家秘笈', 'Explorer Guide')),
      h('div', { class: 'rr-howto-steps' },
        h('div', { class: 'rr-howto-step' }, h('b', {}, '1'), h('span', {}, t('點小溪或按鈕，用單位量出闊度／高度。', 'Tap the scene or button to measure with the unit.'))),
        h('div', { class: 'rr-howto-step' }, h('b', {}, '2'), h('span', {}, t('量一量三個物件，找出剛剛好的一個！', 'Measure all three objects and pick the exact fit!'))),
        h('div', { class: 'rr-howto-step' }, h('b', {}, '3'), h('span', {}, t('搭好橋或繩梯，全隊一起救出新朋友！', 'Cross together and welcome a new friend!'))))),

    h('div', { class: 'rr-map-foot' }, t(`6 個森林關卡 · 每關 3 顆星`, `6 forest stages · 3 stars each`)));

  app().replaceChildren(map);
  map.scrollTop = 0;
}

function stageNode(st, p, isNext) {
  const open = stageOpen(st);
  const stars = stageStars(p, st.id);
  const part = stageParts(st)[0];
  const primaryUnit = partUnits(part).find((x) => x.id === part.recommendedUnit) || partUnits(part)[0];
  const meta = st.id === 's5'
    ? t('選單位 · 闊度', 'Choose a unit · width')
    : st.id === 's6'
      ? t('高度 + 闊度 · 兩段', 'Height + width · 2 parts')
      : `${unitName(part.unit)} · ${part.axis === 'width' ? t('闊度', 'width') : t('高度', 'height')}`;

  const portrait = st.rescue
    ? imgEl(st.rescue.img, 'rr-node-friend-img', st.rescue.en)
    : imgEl('ribbon/assets/world/flag.svg', 'rr-node-friend-img', t('終點', 'Summit'));

  return h('button', {
    class: `rr-node${open ? '' : ' locked'}${stars ? ' done' : ''}${isNext ? ' next-up' : ''}`,
    disabled: !open,
    onclick: open ? () => startStage(st.id) : null,
    'aria-label': `${st.n}. ${st.zh} ${st.en}`,
  },
  h('div', { class: 'rr-node-badge' }, open ? st.n : uiIcon('lock')),
  h('div', { class: 'rr-node-portrait' },
    portrait,
    h('span', { class: 'rr-node-unit-pip' }, imgEl(primaryUnit.img, 'rr-node-unit-img', unitName(primaryUnit)))),
  h('div', { class: 'rr-node-main' },
    h('div', { class: 'rr-node-name' }, st.zh, h('small', {}, st.en)),
    h('div', { class: 'rr-node-meta' }, meta),
    h('div', { class: 'rr-node-stars' }, [0, 1, 2].map((i) => uiIcon('star', i < stars ? 'on' : 'off')))),
  h('div', { class: 'rr-node-go' }, !open ? uiIcon('lock') : stars ? t('再玩', 'PLAY') : isNext ? t('開始', 'START') : t('進入', 'GO')));
}

// ---------------------------------------------------------------- stage
function startStage(id) {
  const stage = stageById(id);
  if (!stage || !stageOpen(stage)) { showMap(); return; }
  state.screen = 'stage';
  state.stageId = id;
  state.partIndex = 0;
  state.hints = 0;
  state.retries = 0;
  state.startedAt = Date.now();
  state.busy = false;
  spoken.clear();
  audio.pop();
  resetPart();
  renderStage();
}

function resetPart() {
  const part = currentPart();
  state.phase = 'measure';
  state.placed = 0;
  state.measured = {};
  state.candidateOrder = [];
  state.selectedCandidate = null;
  state.feedback = null;
  state.hintOn = false;
  const units = part ? partUnits(part) : [];
  state.selectedUnit = units.length === 1 ? units[0].id : null;
}

function currentStage() { return stageById(state.stageId); }
function currentPart() {
  const st = currentStage();
  return st ? stageParts(st)[state.partIndex] || null : null;
}
function currentUnit() {
  const part = currentPart();
  if (!part) return null;
  const units = partUnits(part);
  return units.find((u) => u.id === state.selectedUnit) || (units.length === 1 ? units[0] : null);
}
function fallbackUnit() {
  const part = currentPart();
  if (!part) return null;
  const units = partUnits(part);
  return units.find((u) => u.id === part.recommendedUnit) || units[units.length - 1] || units[0];
}

function phaseLabel(parts) {
  const prefix = parts.length > 1 ? t(`第 ${state.partIndex + 1}/${parts.length} 段 · `, `Part ${state.partIndex + 1}/${parts.length} · `) : '';
  if (state.phase === 'measure') return prefix + t('1. 量一量', '1. Measure');
  if (state.phase === 'choose') return prefix + t('2. 選物件', '2. Choose');
  return prefix + t('3. 出發！', '3. Go!');
}

function renderStage() {
  const stage = currentStage();
  const part = currentPart();
  if (!stage || !part) { showMap(); return; }
  const parts = stageParts(stage);
  const header = h('header', { class: 'rr-stage-head' },
    h('button', { class: 'rr-back', onclick: () => { if (!state.busy) showMap(); }, 'aria-label': '返回 Back' }, uiIcon('back')),
    h('div', { class: 'rr-stage-title' },
      h('b', {}, `${stage.n}. ${stage.zh}`),
      h('small', {}, stage.en)),
    h('div', { class: `rr-part-pill phase-${state.phase}` }, phaseLabel(parts)));
  const scene = renderScene(stage, part);
  const panel = state.phase === 'measure' ? renderMeasurePanel(stage, part)
    : state.phase === 'choose' ? renderChoosePanel(stage, part)
      : renderTraversePanel();
  app().replaceChildren(h('div', { class: `rr-stage ${state.phase}` }, header, scene, panel));
  requestAnimationFrame(() => { fitScene(); paintUnits(); fitBench(); });
  if (state.phase === 'measure') {
    const u = currentUnit() || fallbackUnit();
    if (u) sayOnce(`${stage.id}-${state.partIndex}-m-${state.lang}`, t(`量一量${axisZh(part.axis)}，用${u.zh}由起點排到終點。`, `Measure the ${axisEn(part.axis)} with ${u.en}, from the start to the end.`));
  } else if (state.phase === 'choose') {
    sayOnce(`${stage.id}-${state.partIndex}-c-${state.lang}`, t('量一量三個物件，選出剛剛好的一個。', 'Measure the three objects and choose the exact fit.'));
  }
}

function renderScene(stage, part) {
  const unit = currentUnit() || fallbackUnit();
  const target = targetFor(part, unit.id);
  const span = target;
  const axis = part.axis;
  const canTapScene = state.phase === 'measure' && !!currentUnit();
  const scene = h('div', { class: `rr-scene ${axis} stage-${stage.id}` });
  scene.style.setProperty('--span', span);
  scene.style.setProperty('--unit', '30px');

  scene.append(
    h('div', { class: 'rr-sun-glow' }),
    ...(stage.id === 's5' ? [h('div', { class: 'rr-rainbow' })] : []),
    imgEl('ribbon/assets/world/cloud.svg', 'rr-cloud-img cloud-a', ''),
    imgEl('ribbon/assets/world/cloud.svg', 'rr-cloud-img cloud-b', ''),
    h('div', { class: 'rr-hills' }),
    imgEl('ribbon/assets/world/bush-flowers.svg', 'rr-deco d1', ''),
    imgEl('ribbon/assets/world/mushroom.svg', 'rr-deco d2', ''),
    h('div', { class: 'rr-scene-label' },
      part.unitOptions && !state.selectedUnit
        ? `${t('先選單位', 'Choose a unit')} · ${t(axisZh(axis), axis)}`
        : [unitEl(unit, 'rr-label-unit'), ` ${unitName(unit)} · ${t(axisZh(axis), axis)}`]));

  if (axis === 'width') {
    const gap = h('div', {
      class: `rr-gap${canTapScene ? ' tappable' : ''}`,
      onclick: canTapScene ? addUnit : null,
      title: canTapScene ? t('點這裡放一個單位', 'Tap here to place a unit') : null,
    },
    h('div', { class: 'rr-water' },
      h('div', { class: 'rr-water-wave w1' }),
      h('div', { class: 'rr-water-wave w2' }),
      h('div', { class: 'rr-water-sparkle' })),
    h('div', { class: 'rr-rocks' }),
    measureLine(axis));

    scene.append(
      h('div', { class: 'rr-ground' }),
      h('div', { class: 'rr-start-platform' }),
      gap,
      h('div', { class: 'rr-goal-platform' }),
      h('div', { class: 'rr-squad-zone' }, state.stageId ? stageSquadEls(stage) : null),
      goalWidth(stage),
      h('div', { class: 'rr-bridge' }));
  } else {
    const cliff = h('div', {
      class: `rr-cliff${canTapScene ? ' tappable' : ''}`,
      onclick: canTapScene ? addUnit : null,
    },
    stage.id === 's4' ? h('div', { class: 'rr-waterfall' }, h('div', { class: 'rr-wf-stream' }), h('div', { class: 'rr-wf-mist' })) : null);

    scene.append(
      h('div', { class: 'rr-ground' }),
      cliff,
      h('div', { class: 'rr-top-ledge' }, goalTop(stage)),
      h('div', { class: 'rr-ground-line' }),
      measureLine(axis, canTapScene),
      h('div', { class: 'rr-squad-zone bottom' }, state.stageId ? stageSquadEls(stage) : null),
      h('div', { class: 'rr-bridge vertical' }));
  }
  return scene;
}

function measureLine(axis, tappable = false) {
  return h('div', {
    class: `rr-measure-line ${axis === 'height' ? 'vertical' : ''}${tappable ? ' tappable' : ''}`,
    onclick: tappable ? (e) => { e.stopPropagation(); addUnit(); } : null,
  },
  h('span', { class: 'rr-marker start' }),
  h('div', { class: 'rr-placed' }),
  h('span', { class: 'rr-marker end' }));
}

function stageSquadEls(stage) {
  return stage.squadBefore.map((id, i) => {
    const el = animalEl(SQUAD[id]);
    el.style.animationDelay = `${i * 0.14}s`;
    return el;
  });
}

function goalFigure(stage) {
  return stage.rescue
    ? animalEl(stage.rescue, 'goal-friend')
    : imgEl('ribbon/assets/world/flag.svg', 'rr-goal-flag-img', t('終點', 'Goal'));
}

function goalWidth(stage) {
  const goal = stage.rescue;
  const bubbleText = state.phase === 'traverse'
    ? (goal ? t('太好了！', 'Yay!') : t('到達！', 'Goal!'))
    : (goal ? t('救我！', 'Rescue me!') : t('終點', 'Goal'));
  return h('div', { class: 'rr-goal-zone' },
    h('div', { class: 'rr-bubble' }, bubbleText),
    goalFigure(stage));
}

function goalTop(stage) {
  const goal = stage.rescue;
  const bubbleText = state.phase === 'traverse'
    ? (goal ? t('太好了！', 'Yay!') : t('到達！', 'Goal!'))
    : (goal ? t('救我！', 'Rescue me!') : t('終點', 'Goal'));
  return [
    h('div', { class: 'rr-bubble top-bubble' }, bubbleText),
    goalFigure(stage),
  ];
}

// ---------------------------------------------------------------- scene sizing
function fitScene() {
  const scene = app().querySelector('.rr-scene');
  const part = currentPart();
  if (!scene || !part) return;
  const unit = currentUnit() || fallbackUnit();
  const target = targetFor(part, unit.id);
  const span = target;
  let avail, cap;
  if (part.axis === 'width') {
    avail = scene.clientWidth * 0.44;
    cap = 54;
  } else {
    const ledge = scene.querySelector('.rr-top-ledge');
    const ground = scene.querySelector('.rr-ground-line');
    avail = ledge && ground
      ? Math.max(40, ground.getBoundingClientRect().top - ledge.getBoundingClientRect().bottom - 2)
      : scene.clientHeight * 0.62;
    cap = 66;
  }
  const unitPx = Math.max(12, Math.min(cap, avail / span));
  scene.style.setProperty('--unit', `${unitPx}px`);
  scene.style.setProperty('--span', span);
}

/** Size the candidate bench in real unit pixels so all 3 objects fit cleanly on screen. */
function fitBench() {
  const bench = app().querySelector('.rr-bench');
  const panel = app().querySelector('.rr-bench-panel');
  const part = currentPart();
  if (!bench || !panel || !part) return;
  const unit = currentUnit() || fallbackUnit();
  const maxLen = Math.max(...part.candidates.map((c) => lengthFor(c, unit.id)));
  const vertical = part.axis === 'height';
  const narrow = panel.clientWidth < 720;

  if (vertical) {
    // Keep vertical tracks compact enough that all 3 cards + buttons fit cleanly above bottom bar
    const availH = Math.max(96, Math.min(185, window.innerHeight * 0.25));
    const unitPx = Math.max(11, Math.min(24, availH / (maxLen + 1)));
    bench.style.setProperty('--bench-unit', `${unitPx}px`);
    bench.style.setProperty('--bench-visual', `${(maxLen + 1) * unitPx + 12}px`);
  } else {
    const reserved = narrow ? 150 : 300;
    const availW = Math.max(150, Math.min(460, panel.clientWidth - reserved));
    const unitPx = Math.max(12, Math.min(34, availW / (maxLen + 1.2)));
    bench.style.setProperty('--bench-unit', `${unitPx}px`);
    bench.style.setProperty('--bench-visual', `${(maxLen + 1) * unitPx + 16}px`);
  }
}

// ---------------------------------------------------------------- measuring the obstacle
function paintUnits(popLast = false) {
  const strip = app().querySelector('.rr-measure-line .rr-placed');
  if (!strip) return;
  const unit = currentUnit() || fallbackUnit();
  const target = targetFor(currentPart(), unit.id);
  strip.replaceChildren(...Array.from({ length: state.placed }, (_, i) =>
    h('div', { class: `rr-unit s-${unit.id}${popLast && i === state.placed - 1 ? ' just-placed' : ''}` }, unitEl(unit))));
  strip.classList.toggle('over', state.placed > target);
  strip.classList.toggle('exact-hit', state.placed === target);
  if (popLast && state.placed > 0) {
    spawnCountPop(strip, state.placed);
  }
}

function spawnCountPop(anchor, num) {
  if (document.documentElement.classList.contains('less-motion')) return;
  const pop = h('span', { class: 'rr-count-pop' }, `${num}!`);
  anchor.append(pop);
  setTimeout(() => pop.remove(), 650);
}

function setPanel(panel) {
  const old = app().querySelector('.rr-panel');
  const top = old ? old.scrollTop : 0;
  if (old) old.replaceWith(panel);
  else app().querySelector('.rr-stage')?.append(panel);
  panel.scrollTop = top;
}

function feedbackText(unit) {
  const fb = state.feedback;
  if (!fb) return '';
  if (fb.exact) return t('剛剛好！', 'Exact!');
  if (fb.type === 'short') return t(`還有 ${fb.diff} 個${unit.zh}的空隙，再多放一點吧！`, `${fb.diff} ${unit.en} gap left — try adding more!`);
  return t(`超出了 ${fb.diff} 個${unit.zh}，拿走一點試試！`, `${fb.diff} ${unit.en} too many — try taking some away!`);
}

function renderMeasurePanel(stage, part) {
  const unit = currentUnit();
  if (!unit) return unitChoicePanel(part);
  const axis = part.axis;
  const placed = state.placed;
  const target = targetFor(part, unit.id);
  const fb = state.feedback;
  return h('div', { class: 'rr-panel rr-measure-panel' },
    h('div', { class: 'rr-measure-top' },
      h('div', { class: 'rr-instr' },
        t(`量一量${axisZh(axis)}：用${unit.zh}由起點排到終點！`, `Measure the ${axisEn(axis)}: line up ${unit.en}s from start to end!`),
        h('small', {}, t('可以直接點場景，或按下方綠色按鈕。', 'Tap the scene directly or press the green button below.'))),
      h('div', { class: 'rr-counter-chip' },
        unitEl(unit, 'rr-chip-unit'),
        h('span', { class: 'rr-counter-num' }, placed),
        h('small', {}, t('個', 'placed')))),
    fb ? h('div', { class: 'rr-feedback' + (fb.exact ? ' good' : '') }, feedbackText(unit)) : null,
    h('div', { class: 'rr-actions' },
      h('button', { class: 'rr-btn rr-btn-green rr-btn-big', onclick: addUnit, disabled: placed >= target + MAX_EXTRA },
        unitEl(unit, 'rr-btn-unit'), t(`放一個${unit.zh}`, `Place ${unit.en}`)),
      h('button', { class: 'rr-btn rr-btn-ghost', onclick: undoUnit, disabled: !placed }, uiIcon('undo'), t('拿走', 'Undo')),
      h('span', { class: 'rr-spacer' }),
      h('button', { class: 'rr-btn rr-btn-hint', onclick: showHint }, uiIcon('bulb'), t('提示', 'Hint')),
      h('button', { class: 'rr-btn rr-btn-primary rr-btn-big', onclick: doneMeasure, disabled: !placed }, uiIcon('check'), t('量好了', 'Done')),
      part.unitOptions ? h('button', { class: 'rr-btn rr-btn-ghost rr-btn-sm', onclick: changeUnit }, uiIcon('swap'), t('換單位', 'Switch')) : null),
    state.hintOn ? h('div', { class: 'rr-hint-text' }, uiIcon('bulb'), ' ', t(part.hint.zh, part.hint.en)) : null);
}

function unitChoicePanel(part) {
  return h('div', { class: 'rr-panel' },
    h('div', { class: 'rr-instr' },
      t('先選一個合適的單位！', 'Pick a unit to measure with!'),
      h('small', {}, t('短小的單位適合小物件；長積木適合寬闊的峽谷。', 'Small units suit small gaps; long blocks are faster for wide canyons.'))),
    h('div', { class: 'rr-unit-choice' }, part.unitOptions.map((u) => h('button', {
      class: 'rr-choice' + (state.selectedUnit === u.id ? ' on' : ''),
      onclick: () => chooseUnit(u.id),
    },
    h('div', { class: 'rr-choice-head' }, unitEl(u, 'rr-choice-img'), h('div', {}, h('b', {}, u.zh), h('small', {}, u.en))),
    h('div', { class: 'rr-mini-row' }, Array.from({ length: 4 }, () => unitEl(u, 'rr-choice-mini')))))),
    h('div', { class: 'rr-hint-text' }, uiIcon('bulb'), ' ', t('想數得更快更輕鬆？試試選長積木！', 'Want to count faster? Try the long block!')));
}

function chooseUnit(id) {
  state.selectedUnit = id;
  state.placed = 0;
  state.measured = {};
  state.candidateOrder = [];
  state.selectedCandidate = null;
  state.feedback = null;
  state.hintOn = false;
  audio.pop();
  renderStage();
}

function changeUnit() {
  state.selectedUnit = null;
  state.placed = 0;
  state.measured = {};
  state.selectedCandidate = null;
  state.feedback = null;
  state.hintOn = false;
  audio.undo();
  renderStage();
}

function addUnit() {
  const part = currentPart(); const unit = currentUnit();
  if (!part || !unit || state.phase !== 'measure') return;
  const target = targetFor(part, unit.id);
  if (state.placed >= target + MAX_EXTRA) return;
  state.placed++;
  state.feedback = null;
  paintUnits(true);
  setPanel(renderMeasurePanel(currentStage(), part));
  audio.place(state.placed);
  if (state.placed === target) audio.exact();
}

function undoUnit() {
  if (!state.placed || state.phase !== 'measure') return;
  state.placed--;
  state.feedback = null;
  paintUnits(false);
  setPanel(renderMeasurePanel(currentStage(), currentPart()));
  audio.undo();
}

function showHint() {
  const part = currentPart();
  if (!part) return;
  state.hints++;
  state.hintOn = true;
  audio.tick();
  setPanel(renderMeasurePanel(currentStage(), part));
  const marker = app().querySelector('.rr-marker.start');
  if (marker) marker.classList.add('hint-pulse');
  setTimeout(() => marker?.classList.remove('hint-pulse'), 1800);
}

function doneMeasure() {
  const part = currentPart(); const unit = currentUnit();
  if (!part || !unit) return;
  const target = targetFor(part, unit.id);
  const fb = measureFeedback(target, state.placed);
  if (fb.exact) {
    state.feedback = null;
    state.candidateOrder = shuffled(part.candidates.map((c) => c.id));
    state.phase = 'choose';
    state.hintOn = false;
    audio.success();
    renderStage();
    showSceneNote(t('量得剛剛好！', 'Exact fit!'));
    return;
  }
  state.retries++;
  state.feedback = { type: fb.short ? 'short' : 'long', diff: Math.abs(fb.diff) };
  audio.fail();
  setPanel(renderMeasurePanel(currentStage(), part));
  showSceneNote(t('再量一次！', 'Try again!'), true);
}

// ---------------------------------------------------------------- measuring the three candidates
function renderChoosePanel(stage, part) {
  const unit = currentUnit() || fallbackUnit();
  const target = targetFor(part, unit.id);
  const fb = state.feedback;
  const allMeasured = part.candidates.every((c) => state.measured[c.id] === lengthFor(c, unit.id));

  return h('div', { class: 'rr-panel rr-bench-panel' },
    h('div', { class: 'rr-bench-head' },
      h('div', { class: 'rr-instr' },
        t('量一量三個物件，選出剛剛好的一個！', 'Measure all 3 objects and pick the exact fit!'),
        h('small', {}, t('點物件下方的量尺放上單位。', 'Tap each object\'s track to place units.'))),
      h('div', { class: 'rr-target-pill' },
        unitEl(unit, 'rr-target-unit'),
        h('span', {}, t(`目標：${target} 個${unit.zh}`, `Goal: ${target} ${unit.en}s`))),
      h('button', { class: 'rr-btn rr-btn-hint rr-btn-sm', onclick: showChooseHint }, uiIcon('bulb'), t('提示', 'Hint'))),
    fb ? h('div', { class: 'rr-feedback' + (fb.exact ? ' good' : '') }, feedbackText(unit)) : null,
    state.hintOn ? h('div', { class: 'rr-hint-text' }, uiIcon('bulb'), ' ', t(part.hint.zh, part.hint.en)) : null,
    h('div', { class: `rr-bench ${part.axis}` }, orderedCandidates(part).map((c) => benchRow(c, unit, part.axis))),
    allMeasured ? h('div', { class: 'rr-all-done-banner' }, t('三個都量好了！按「用這個」搭好橋吧！', 'All 3 measured! Tap "Use this" on the exact match!')) : null);
}

function shuffled(ids) {
  const out = ids.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function orderedCandidates(part) {
  if (!state.candidateOrder || state.candidateOrder.length !== part.candidates.length) return part.candidates;
  const byId = new Map(part.candidates.map((c) => [c.id, c]));
  return state.candidateOrder.map((id) => byId.get(id)).filter(Boolean);
}

function benchRow(c, unit, axis) {
  const len = lengthFor(c, unit.id);
  const placed = state.measured[c.id] || 0;
  const measured = placed === len;
  const over = placed > len;
  const units = Array.from({ length: placed }, () => h('span', { class: 'rr-track-unit' }, unitEl(unit, 'rr-track-img')));

  const countBadge = h('span', { class: `rr-track-count${measured ? ' exact' : ''}${over ? ' over' : ''}` },
    measured ? [uiIcon('check', 'rr-ico-xs'), `${placed}`] : `${placed}`);

  const row = h('div', { class: `rr-bench-row${measured ? ' measured' : ''}`, 'data-cand': c.id },
    h('div', {
      class: 'rr-bench-visual',
      onclick: (e) => { if (!e.target.closest('.rr-track')) placeOnTrack(c); },
    },
      h('div', { class: 'rr-bench-obj' }, imgEl(c.img, 'rr-obj-img', c.en)),
      h('div', { class: 'rr-bench-track-wrap' },
        h('button', {
          class: `rr-track${placed === 0 ? ' prompt-tap' : ''}`, type: 'button',
          onclick: () => placeOnTrack(c),
          disabled: placed >= len + 1,
          'aria-label': t(`在${c.zh}的量尺上放一個單位`, `Place a unit on the ${c.en} track`),
        },
        h('span', { class: 'rr-track-units' }, units),
        h('span', { class: 'rr-track-mark start' }),
        h('span', { class: 'rr-track-mark end' })),
        countBadge)),
    h('div', { class: 'rr-bench-info' },
      h('div', { class: 'rr-bench-name' }, c.zh, h('small', {}, c.en)),
      h('div', { class: 'rr-track-actions' },
        h('button', { class: 'rr-btn rr-btn-ghost rr-btn-sm', onclick: () => undoOnTrack(c), disabled: !placed, 'aria-label': t('拿走一個', 'Undo') }, uiIcon('undo')),
        h('button', { class: `rr-btn rr-btn-green rr-btn-sm${measured ? ' ready' : ''}`, onclick: () => chooseCandidate(c), disabled: !measured }, t('用這個', 'Use this')))));
  row.style.setProperty('--len', len);
  return row;
}

function placeOnTrack(c) {
  const unit = currentUnit() || fallbackUnit();
  const len = lengthFor(c, unit.id);
  const placed = state.measured[c.id] || 0;
  if (placed >= len + 1) return;
  const next = placed + 1;
  state.measured[c.id] = next;
  state.feedback = null;
  audio.place(next);
  if (next === len) audio.exact();
  setPanel(renderChoosePanel(currentStage(), currentPart()));
  fitBench();
}

function undoOnTrack(c) {
  const placed = state.measured[c.id] || 0;
  if (!placed) return;
  state.measured[c.id] = placed - 1;
  state.feedback = null;
  audio.undo();
  setPanel(renderChoosePanel(currentStage(), currentPart()));
  fitBench();
}

function chooseCandidate(c) {
  const part = currentPart(); const unit = currentUnit() || fallbackUnit();
  const target = targetFor(part, unit.id);
  const len = lengthFor(c, unit.id);
  if ((state.measured[c.id] || 0) !== len) return;
  const fb = fitOf(target, len);
  if (fb.exact) {
    state.selectedCandidate = c;
    state.feedback = { exact: true };
    state.phase = 'traverse';
    audio.success();
    renderStage();
    traverse();
    return;
  }
  state.retries++;
  state.feedback = { type: fb.short ? 'short' : 'long', diff: Math.abs(fb.diff) };
  audio.fail();
  setPanel(renderChoosePanel(currentStage(), part));
  fitBench();
  const row = app().querySelector(`[data-cand="${c.id}"]`);
  row?.classList.add('wrong');
  setTimeout(() => row?.classList.remove('wrong'), 600);
  showSceneNote(t(`${len} 個，${fb.short ? '太短' : '太長'}了！`, `${len} units — ${fb.short ? 'too short' : 'too long'}!`), true);
}

function showChooseHint() {
  const part = currentPart();
  if (!part) return;
  state.hints++;
  state.hintOn = true;
  audio.tick();
  setPanel(renderChoosePanel(currentStage(), part));
  fitBench();
}

// ---------------------------------------------------------------- traverse
function renderTraversePanel() {
  return h('div', { class: 'rr-panel rr-traverse-panel' },
    h('div', { class: 'rr-instr' }, t('量得剛剛好，全隊出發！', 'Exact fit — everyone, go!')),
    h('div', { class: 'rr-feedback good' }, t('大家正在一起過橋／爬崖……', 'The whole rescue squad is crossing together…')));
}

async function traverse() {
  if (state.busy) return;
  state.busy = true;
  const stage = currentStage();
  const part = currentPart();
  const scene = app().querySelector('.rr-scene');
  if (!stage || !part || !scene) { state.busy = false; return; }
  const axis = part.axis;
  fitScene();
  await new Promise((resolve) => requestAnimationFrame(resolve));
  const bridge = scene.querySelector('.rr-bridge');
  if (bridge && state.selectedCandidate) {
    bridge.replaceChildren(imgEl(state.selectedCandidate.img, 'rr-bridge-img', state.selectedCandidate.en));
  }
  const sRect = scene.getBoundingClientRect();
  if (axis === 'width') {
    const gap = scene.querySelector('.rr-gap');
    if (bridge && gap) {
      const gRect = gap.getBoundingClientRect();
      bridge.style.left = `${gRect.left - sRect.left}px`;
      bridge.style.top = `${gRect.top - sRect.top - 10}px`;
      bridge.style.transform = 'none';
      bridge.style.width = `${gRect.width}px`;
      bridge.style.height = 'auto';
    }
  } else {
    const ledge = scene.querySelector('.rr-top-ledge');
    const ground = scene.querySelector('.rr-ground-line');
    if (bridge && ledge && ground) {
      const lRect = ledge.getBoundingClientRect();
      const grRect = ground.getBoundingClientRect();
      const bottomPx = Math.max(0, sRect.bottom - grRect.top);
      const exactH = Math.max(40, grRect.top - lRect.bottom + 4);
      bridge.style.bottom = `${bottomPx}px`;
      bridge.style.height = `${exactH}px`;
      bridge.style.width = 'auto';
    }
  }
  // Freeze idle CSS animation immediately so WAAPI never fights CSS transform (prevents start/end flash)
  const animals = [...scene.querySelectorAll('.rr-squad-zone .rr-animal')];
  animals.forEach((a) => a.classList.add('marching'));
  audio.success();
  await sleep(460);
  if (state.screen !== 'stage' || state.stageId !== stage.id) { state.busy = false; return; }
  const less = document.documentElement.classList.contains('less-motion');
  const goal = scene.querySelector(axis === 'width' ? '.rr-goal-zone' : '.rr-top-ledge');
  const gRect = goal ? goal.getBoundingClientRect() : null;
  const bRect = bridge?.getBoundingClientRect();
  const STAGGER_MS = 175;

  // Move the whole squad together in a snappy marching queue!
  const marchPromises = animals.map((a, i) => {
    const r = a.getBoundingClientRect();
    const delay = i * STAGGER_MS;
    if (less || !gRect || !a.animate) {
      return sleep(delay + 180).then(() => {
        if (state.screen === 'stage' && state.stageId === stage.id) audio.climb();
      });
    }
    const spread = (i - (animals.length - 1) / 2) * 16;
    const goalY = axis === 'width'
      ? gRect.top + gRect.height * 0.56
      : gRect.top + 2;
    let frames;
    let duration;
    if (axis === 'height') {
      const climbX = (bRect ? bRect.left + bRect.width / 2 : r.left + r.width / 2) - (r.left + r.width / 2);
      const endX = climbX + spread;
      const dy = goalY - (r.top + r.height / 2);
      const steps = Math.max(8, Math.min(16, Math.round((Math.abs(climbX) + Math.abs(dy)) / 24)));
      const base = 0.34;
      frames = Array.from({ length: steps + 1 }, (_, n) => {
        const p = n / steps;
        const done = n === steps;
        let x, y, lean;
        if (p <= base) {
          x = climbX * (p / base);
          y = done ? 0 : n % 2 ? -7 : 0;
          lean = done ? 0 : n % 2 ? 5 : -5;
        } else {
          const cp = (p - base) / (1 - base);
          x = climbX + (endX - climbX) * Math.max(0, (cp - 0.7) / 0.3) + (done ? 0 : n % 2 ? 4 : -4);
          y = dy * cp;
          lean = done ? 0 : n % 2 ? -4 : 4;
        }
        return { offset: p, transform: `translate(${x}px, ${y}px) rotate(${lean}deg)` };
      });
      duration = Math.max(820, Math.min(1150, (Math.abs(climbX) + Math.abs(dy)) * 3.2));
    } else {
      const dx = (gRect.left + gRect.width * 0.36 + spread) - (r.left + r.width / 2);
      const dy = goalY - (r.top + r.height / 2);
      const steps = Math.max(6, Math.min(14, Math.round(Math.hypot(dx, dy) / 26)));
      frames = Array.from({ length: steps + 1 }, (_, n) => {
        const p = n / steps;
        const hop = n === steps ? 0 : n % 2 ? -9 : 0;
        const lean = n === steps ? 0 : n % 2 ? 5 : -5;
        return { offset: p, transform: `translate(${dx * p}px, ${dy * p + hop}px) rotate(${lean}deg)` };
      });
      duration = Math.max(650, Math.min(950, Math.abs(dx) * 3.4));
    }
    setTimeout(() => {
      if (state.screen === 'stage' && state.stageId === stage.id) audio.climb();
    }, delay);
    const anim = a.animate(frames, {
      duration, delay, easing: 'linear', fill: 'forwards',
    });
    return anim.finished.catch(() => {});
  });
  await Promise.all(marchPromises);
  if (state.screen !== 'stage' || state.stageId !== stage.id) { state.busy = false; return; }
  const goalAnimal = goal?.querySelector('.rr-animal');
  if (goalAnimal) { goalAnimal.classList.add('cheer'); goalAnimal.style.animationIterationCount = '2'; }
  if (stage.rescue) showSceneNote(t(`救到${stage.rescue.zh}了！`, `You rescued the ${stage.rescue.en}!`));
  audio.success();
  await sleep(680);
  if (state.screen !== 'stage' || state.stageId !== stage.id) { state.busy = false; return; }
  state.busy = false;
  if (state.partIndex < stageParts(stage).length - 1) {
    state.partIndex++;
    resetPart();
    audio.pop();
    renderStage();
    showSceneNote(t('第二段開始！', 'Part 2!'));
    return;
  }
  finishStage();
}

// ---------------------------------------------------------------- clear
function finishStage() {
  const stage = currentStage();
  if (!stage) return;
  const stars = starsFor({ exact: true, hints: state.hints, retries: state.retries });
  if (stars === 3) state.streak++;
  else state.streak = 0;

  state.progress = recordResult(state.progress || emptyProgress(), stage.id, stars);
  if (!testMode()) saveProgress(player.uid, state.progress);
  logAttempt({
    game: 'ribbon', mode: stageMode(stage.id), kind: 'level', stars,
    mistakes: state.retries, durationSec: Math.max(1, Math.round((Date.now() - state.startedAt) / 1000)),
  });
  state.screen = 'clear';
  state.lastClear = { stage, stars };
  state.justRescued = stage.rescue ? stage.rescue.id : null;
  document.querySelectorAll('.rr-modal').forEach((m) => m.remove());
  renderClear(stage, stars);
  audio.fanfare();
  confetti();
  audio.say(t(`${stage.zh}完成！`, `${stage.en} complete!`), state.lang === 'zh' ? 'zh-HK' : 'en-US');
}

function recapText(stage) {
  return stageParts(stage).map((p) => p.recap[state.lang]).join(' ');
}

function renderClear(stage, stars) {
  const rescue = stage.rescue;
  const card = h('div', { class: 'rr-modal-card' },
    rescue
      ? h('div', { class: 'rr-clear-spotlight' }, animalEl(rescue, 'cheer'))
      : h('div', { class: 'rr-clear-spotlight' }, imgEl('ribbon/assets/world/flag.svg', 'rr-clear-flag', '')),
    h('h2', {}, rescue ? t(`救到${rescue.zh}了！`, `You rescued the ${rescue.en}!`) : t('山頂大橋完成！', 'Summit Bridge complete!')),
    h('p', {}, t('你量得剛剛好，森林小隊一起安全過關了！', 'Spot-on measuring! The whole forest squad made it across!')),
    stars === 3 ? h('div', { class: 'rr-perfect-pill' },
      state.streak >= 2
        ? t(`完美小達人 · 連中 ${state.streak} 關！`, `Perfect Measurer · ${state.streak} in a row!`)
        : t('一次就量準！太棒了！', 'Exact on the first try!')) : null,
    h('div', { class: 'rr-stars' }, [0, 1, 2].map(() => h('span', { class: 'rr-star' }, uiIcon('star')))),
    h('div', { class: 'rr-recap' }, recapText(stage)),
    h('div', { class: 'rr-parade' }, squadAfter(stage).map((a) => animalEl(a))),
    testMode() ? h('div', { class: 'rr-test-note' }, t('測試模式：進度不會儲存', 'Test mode: progress not saved')) : null,
    h('div', { class: 'rr-modal-btns' },
      h('button', { class: 'rr-btn rr-btn-ghost', onclick: () => { modal.remove(); startStage(stage.id); } }, uiIcon('replay'), t('再玩', 'Replay')),
      h('button', { class: 'rr-btn rr-btn-primary', onclick: () => { modal.remove(); showMap(); } }, uiIcon('map'), t('回到地圖 · 看看小隊', 'Back to Map · See Squad'))));
  const modal = h('div', { class: 'rr-modal' }, card);
  document.body.append(modal);
  const starEls = [...card.querySelectorAll('.rr-star')];
  starEls.forEach((el, i) => {
    if (i < stars) setTimeout(() => { el.classList.add('on'); audio.star(i); }, 280 + i * 300);
  });
}

// ---------------------------------------------------------------- Rush Mode (Unit 1M1 fluency)
const RUSH_TABS = [{ key: 'ribbonRush', label: '⚡ 森林量度快手 Rush' }];

function abortRush() {
  stopTimer();
  endFever();
  $('hud')?.classList.add('hidden');
  state.rush = null;
}

function showRushLeaderboard() {
  $('leaderboardScreen').classList.remove('hidden');
  renderLeaderboard(RUSH_TABS, 'ribbonRush');
}

function startRush() {
  const p = state.progress || emptyProgress();
  if (!isRushOpen(p, unlock(), testMode())) { showMap(); return; }
  abortRush();
  document.querySelectorAll('.rr-modal').forEach((m) => m.remove());
  const timeLimit = Number(settings.ribbonTimeLimit) || 60;
  const seedParam = Number(params.get('seed'));
  const seed = Number.isFinite(seedParam) && seedParam > 0 ? seedParam : ((Date.now() & 0xffffff) || 1);
  state.screen = 'rush';
  state.stageId = null;
  state.busy = false;
  state.rush = {
    seed,
    index: 0,
    q: genRushQuestion(seed, 0),
    picked: [],
    locked: false,
    feedback: null, // 'good' | 'bad'
    confusions: [],
  };
  initAudio();
  resetEngine(timeLimit);
  $('hud')?.classList.remove('hidden');
  startTimer(timeLimit, finishRush);
  audio.pop();
  renderRush();
}

function finishRush() {
  if (state.screen !== 'rush') return;
  const rush = state.rush;
  stopTimer();
  endFever();
  $('hud')?.classList.add('hidden');
  if (rush && rush.confusions.length && !testMode()) {
    // Include confusions on the timed attempt record
    logAttempt({
      game: 'ribbon', mode: 'ribbonRush', kind: 'timed',
      score: engine.score,
      accuracy: engine.totalAttempts ? Math.round(engine.correctAttempts / engine.totalAttempts * 100) : 0,
      maxCombo: engine.maxCombo,
      durationSec: Number(settings.ribbonTimeLimit) || 60,
      confusions: rush.confusions,
    });
  }
  audio.fanfare();
  confetti();
  saveScore('ribbonRush').then(() => showRankPopup(engine.score, showRushLeaderboard));
}

function submitRushAnswer(ans, event) {
  const rush = state.rush;
  if (!rush || rush.locked || state.screen !== 'rush') return;
  const q = rush.q;
  const ok = checkRushAnswer(q, ans);
  rush.locked = true;
  rush.feedback = ok ? 'good' : 'bad';

  if (ok) {
    const pts = registerHit(true, 100);
    audio.exact();
    if (event && event.clientX) spawnParticle(event.clientX, event.clientY, engine.isFever ? `+${pts} 🔥` : `+${pts}`);
  } else {
    registerHit(false, 0);
    audio.fail();
    rush.confusions.push({ item: q.confusionKey || q.kind, picked: Array.isArray(ans) ? ans.join(',') : String(ans) });
  }
  renderRush();
  setTimeout(() => {
    if (state.screen !== 'rush' || !state.rush) return;
    rush.index++;
    rush.q = genRushQuestion(rush.seed, rush.index);
    rush.picked = [];
    rush.locked = false;
    rush.feedback = null;
    renderRush();
  }, ok ? 380 : 950);
}

function toggleHeightPot(letter, event) {
  const rush = state.rush;
  if (!rush || rush.locked || rush.q.kind !== 'heights') return;
  if (rush.q.pickCount === 1) {
    submitRushAnswer(letter, event);
    return;
  }
  const idx = rush.picked.indexOf(letter);
  if (idx >= 0) rush.picked.splice(idx, 1);
  else rush.picked.push(letter);
  audio.pop();
  if (rush.picked.length === 2) {
    submitRushAnswer(rush.picked.slice(), event);
  } else {
    renderRush();
  }
}

function toggleOrderItem(label, event) {
  const rush = state.rush;
  if (!rush || rush.locked || rush.q.kind !== 'order') return;
  const idx = rush.picked.indexOf(label);
  if (idx >= 0) {
    rush.picked.splice(idx, 1);
    audio.undo();
    renderRush();
    return;
  }
  rush.picked.push(label);
  audio.place(rush.picked.length);
  if (rush.picked.length === 3) {
    submitRushAnswer(rush.picked.slice(), event);
  } else {
    renderRush();
  }
}

function rushTypeTag(kind) {
  const map = {
    attr: t('比較特徵', 'Compare'),
    heights: t('高矮與一樣高', 'Tallest & Same'),
    order: t('排次序', 'Order Length'),
    middleman: t('中間人比較', 'Middleman'),
    distance: t('距離與起點', 'Distance'),
    units: t('自訂單位', 'Unit Count'),
  };
  return map[kind] || '';
}

function renderRush() {
  const rush = state.rush;
  if (!rush) { showMap(); return; }
  const q = rush.q;
  const fbClass = rush.feedback ? ` fb-${rush.feedback}` : '';

  const stage = renderRushVisual(q, rush);
  const controls = renderRushControls(q, rush);

  const card = h('div', { class: `rr-rush-wrap${fbClass}` },
    h('div', { class: 'rr-rush-card' },
      h('div', { class: 'rr-rush-top' },
        h('span', { class: 'rr-rush-tag' }, rushTypeTag(q.kind)),
        h('span', { class: 'rr-rush-qnum' }, `#${rush.index + 1}`)),
      h('h2', { class: 'rr-rush-prompt' }, t(q.prompt.zh, q.prompt.en)),
      stage,
      controls,
      rush.feedback === 'bad'
        ? h('div', { class: 'rr-rush-tip' }, t('留意虛線對齊或比較線索！', 'Watch the alignment guide & clues!'))
        : null));

  app().replaceChildren(card);
}

function renderRushVisual(q, rush) {
  if (q.kind === 'attr') {
    return h('div', { class: 'rr-rush-stage attr' },
      h('div', { class: 'rr-attr-pair' },
        h('div', { class: 'rr-attr-item' },
          h('div', { class: 'rr-attr-pic' }, imgEl(q.left.img, 'rr-rush-img', q.left.en)),
          h('span', { class: 'rr-attr-name' }, t(q.left.zh, q.left.en))),
        h('div', { class: 'rr-attr-vs' }, 'VS'),
        h('div', { class: 'rr-attr-item' },
          h('div', { class: 'rr-attr-pic' }, imgEl(q.right.img, 'rr-rush-img', q.right.en)),
          h('span', { class: 'rr-attr-name' }, t(q.right.zh, q.right.en)))));
  }

  if (q.kind === 'heights') {
    return h('div', { class: 'rr-rush-stage heights' },
      h('div', { class: 'rr-heights-floor' },
        q.pots.map((p) => {
          const sel = rush.picked.includes(p.letter);
          const isAns = rush.feedback === 'bad' && (Array.isArray(q.answer) ? q.answer.includes(p.letter) : q.answer === p.letter);
          return h('button', {
            type: 'button',
            class: `rr-pot-btn h-${p.h}${sel ? ' picked' : ''}${isAns ? ' reveal' : ''}`,
            onclick: (e) => toggleHeightPot(p.letter, e),
          },
          h('div', { class: 'rr-pot-img-wrap' }, imgEl(p.img, 'rr-pot-img', p.letter)));
        })),
      h('div', { class: 'rr-baseline' }),
      h('div', { class: 'rr-heights-letters' },
        q.pots.map((p) => {
          const sel = rush.picked.includes(p.letter);
          return h('button', {
            type: 'button',
            class: `rr-pot-letter-btn${sel ? ' picked' : ''}`,
            onclick: (e) => toggleHeightPot(p.letter, e),
          }, p.letter);
        })));
  }

  if (q.kind === 'order') {
    const orderSlots = [0, 1, 2].map((idx) => {
      const lbl = rush.picked[idx];
      const item = lbl ? q.items.find((x) => x.label === lbl) : null;
      return h('div', { class: `rr-ord-slot${item ? ' filled' : ''}` },
        h('span', { class: 'rr-ord-num' }, idx + 1),
        h('span', { class: 'rr-ord-val' }, item ? `${item.label} · ${t(item.zh, item.en)}` : '…'));
    });
    return h('div', { class: 'rr-rush-stage order' },
      h('div', { class: 'rr-ord-lanes' },
        h('div', { class: 'rr-start-tag' }, t('起點', 'Start')),
        q.items.map((it) => {
          const rank = rush.picked.indexOf(it.label);
          return h('button', {
            type: 'button',
            class: `rr-ord-row len-${it.len}${rank >= 0 ? ' picked' : ''}`,
            onclick: (e) => toggleOrderItem(it.label, e),
          },
          h('span', { class: 'rr-ord-badge' }, it.label),
          h('div', { class: `rr-ord-bar len-${it.len}` }, imgEl(it.img, 'rr-ord-img', it.en)),
          h('span', { class: 'rr-ord-name' }, t(it.zh, it.en)),
          rank >= 0 ? h('span', { class: 'rr-ord-rank' }, rank + 1) : null);
        })),
      h('div', { class: 'rr-ord-slots' }, orderSlots));
  }

  if (q.kind === 'middleman') {
    return h('div', { class: 'rr-rush-stage middleman' },
      q.clues.map((c) => h('div', { class: 'rr-clue-row' },
        h('div', { class: 'rr-clue-chip' }, imgEl(c.a.img, 'rr-clue-img', c.a.en), h('span', {}, t(c.a.zh, c.a.en))),
        h('span', { class: 'rr-clue-rel' }, t('比', 'is'), state.lang === 'en' ? [h('b', {}, ` ${c.relEn} `), 'than'] : null),
        h('div', { class: 'rr-clue-chip mid' }, imgEl(c.b.img, 'rr-clue-img', c.b.en), h('span', {}, t(c.b.zh, c.b.en))),
        state.lang === 'zh' ? h('span', { class: 'rr-clue-rel' }, h('b', {}, c.relZh), '。') : null)));
  }

  if (q.kind === 'distance') {
    if (q.mode === 'toys') {
      const leftDist = q.left.dist === 1 ? 'near' : 'far';
      const rightDist = q.right.dist === 1 ? 'near' : 'far';
      return h('div', { class: 'rr-rush-stage dist-toys' },
        h('div', { class: 'rr-toy-arena' },
          h('div', { class: `rr-toy-line-seg left-${leftDist}` }),
          h('div', { class: `rr-toy-line-seg right-${rightDist}` }),
          h('div', { class: `rr-toy-actor left-${leftDist}` },
            imgEl(q.left.img, 'rr-toy-img', q.left.en),
            h('span', {}, t(q.left.zh, q.left.en))),
          h('div', { class: 'rr-toy-actor center-bear' },
            imgEl(q.bear.img, 'rr-toy-img', q.bear.en),
            h('span', {}, t(q.bear.zh, q.bear.en))),
          h('div', { class: `rr-toy-actor right-${rightDist}` },
            imgEl(q.right.img, 'rr-toy-img', q.right.en),
            h('span', {}, t(q.right.zh, q.right.en)))));
    }

    return h('div', { class: 'rr-rush-stage beanbags' },
      q.clue ? h('div', { class: 'rr-bean-clue' }, t(q.clue.zh, q.clue.en)) : null,
      h('div', { class: 'rr-bean-field' },
        h('div', { class: 'rr-start-rope' }, h('span', {}, t('起點', 'Start'))),
        q.bags.map((b) => h('button', {
          type: 'button',
          class: `rr-bean-lane${rush.feedback === 'bad' && q.answer === b.id ? ' reveal' : ''}`,
          onclick: (e) => submitRushAnswer(b.id, e),
        },
        h('div', { class: `rr-bean-track dist-${b.dist}` },
          h('div', { class: 'rr-bean-line' }),
          imgEl(b.img, 'rr-bean-img', b.en),
          h('span', { class: 'rr-bean-lbl' }, t(b.zh, b.en)))))));
  }

  // kind === 'units'
  return h('div', { class: 'rr-rush-stage units' },
    [q.red, q.purple].map((car) => h('div', { class: 'rr-unit-row' },
      h('div', { class: 'rr-unit-car-wrap' },
        h('div', { class: `rr-unit-car-box len-${car.count}` }, imgEl(car.img, 'rr-unit-car-img', car.en)),
        h('div', { class: 'rr-unit-stickers' },
          Array.from({ length: car.count }, () => imgEl(q.unitImg, 'rr-sticker-img', '')))),
      h('span', { class: 'rr-unit-car-lbl' }, t(car.zh, car.en)))));
}

function renderRushControls(q, rush) {
  if (q.kind === 'heights' || q.kind === 'order' || (q.kind === 'distance' && q.mode === 'beanbag')) {
    return h('div', { class: 'rr-rush-hint-bar' },
      q.kind === 'heights' && q.pickCount === 2
        ? t(`已選 ${rush.picked.length}/2 盆`, `Picked ${rush.picked.length}/2`)
        : q.kind === 'order'
          ? t(`已排 ${rush.picked.length}/3 件（再點可取消）`, `Ordered ${rush.picked.length}/3 (tap to undo)`)
          : t('直接點圖案作答！', 'Tap directly on the picture!'));
  }
  return h('div', { class: 'rr-rush-opts' },
    (q.options || []).map((opt) => h('button', {
      type: 'button',
      class: `rr-btn rr-rush-opt${rush.feedback === 'bad' && q.answer === opt.id ? ' reveal' : ''}`,
      disabled: rush.locked,
      onclick: (e) => submitRushAnswer(opt.id, e),
    },
    opt.img ? imgEl(opt.img, 'rr-opt-img', opt.en) : null,
    h('span', {}, t(opt.zh, opt.en)))));
}

// ---------------------------------------------------------------- effects
function confetti(n = 48) {
  if (document.documentElement.classList.contains('less-motion')) return;
  const layer = h('div', { class: 'rr-confetti' });
  const colours = ['#ffd43b', '#ff6b9d', '#51cf66', '#74c0fc', '#ff922b', '#b197fc', '#fff9e8'];
  for (let i = 0; i < n; i++) {
    const c = h('i');
    c.style.left = `${6 + Math.random() * 88}%`;
    c.style.background = colours[i % colours.length];
    c.style.setProperty('--dx', `${Math.round(Math.random() * 340 - 170)}px`);
    c.style.setProperty('--rot', `${Math.round(240 + Math.random() * 540)}deg`);
    c.style.animationDuration = `${1.7 + Math.random() * 1.4}s`;
    c.style.animationDelay = `${Math.random() * 0.45}s`;
    c.style.borderRadius = Math.random() < 0.4 ? '50%' : '3px';
    layer.append(c);
  }
  document.body.append(layer);
  setTimeout(() => layer.remove(), 3800);
}

function showSceneNote(text, bad = false) {
  const scene = app().querySelector('.rr-scene');
  if (!scene) return;
  scene.querySelectorAll('.rr-scene-note').forEach((n) => n.remove());
  const note = h('div', { class: 'rr-scene-note' + (bad ? ' bad' : '') }, text);
  scene.append(note);
  setTimeout(() => note.remove(), 1200);
}

// ---------------------------------------------------------------- chrome / boot
$('loginBtn').addEventListener('click', signIn);
$('muteBtn').textContent = audio.muted ? '🔇' : '🔊';
$('muteBtn').addEventListener('click', () => {
  audio.muted = !audio.muted;
  $('muteBtn').textContent = audio.muted ? '🔇' : '🔊';
  if (audio.muted) audio.stop();
});
$('langBtn').addEventListener('click', () => {
  state.lang = state.lang === 'zh' ? 'en' : 'zh';
  audio.lang = state.lang === 'zh' ? 'zh-HK' : 'en-US';
  $('langBtn').textContent = state.lang === 'zh' ? 'EN' : '繁';
  audio.stop();
  spoken.clear();
  if (state.screen === 'map') showMap();
  else if (state.screen === 'stage') renderStage();
  else if (state.screen === 'rush') renderRush();
  else if (state.screen === 'clear' && state.lastClear) {
    document.querySelectorAll('.rr-modal').forEach((m) => m.remove());
    renderClear(state.lastClear.stage, state.lastClear.stars);
  }
});
$('rushQuitBtn')?.addEventListener('click', showMap);
$('lbClose')?.addEventListener('click', () => { $('leaderboardScreen').classList.add('hidden'); showMap(); });
$('lbBack')?.addEventListener('click', () => { $('leaderboardScreen').classList.add('hidden'); showMap(); });
document.addEventListener('pointerdown', () => audio.unlock(), { passive: true });
window.addEventListener('resize', () => {
  if (state.screen === 'stage') { fitScene(); fitBench(); }
});
mountTeacherModal(() => {
  if (state.screen === 'map') showMap();
  document.documentElement.classList.toggle('less-motion', !!settings.lessMotion);
});
window.__ribbon = { state, startStage, startRush, showMap, audio, get progress() { return state.progress; } };

const isLocal = ['localhost', '127.0.0.1'].includes(location.hostname)
  || /^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(location.hostname);

if (isLocal && params.has('dev')) {
  player.name = 'Dev';
  enterTestMode();
  loadProgress(null).then((p) => { state.progress = p || emptyProgress(); startGame(); });
} else {
  onUser(async (p) => {
    state.progress = await loadProgress(p && p.uid);
    if (!state.progress) state.progress = emptyProgress();
    startGame();
  }, () => {
    $('loginSpinner').classList.add('hidden');
    $('loginBtn').classList.remove('hidden');
  });
}
