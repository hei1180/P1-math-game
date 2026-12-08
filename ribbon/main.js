// Ribbon Rescue 繩索救援 — P1 1M1 length & height with non-standard units.
//
// Six jungle stages. Every stage: measure the gap/cliff with one unit, measure three candidate
// objects with the same unit, pick the exact fit, and the whole rescued squad crosses together.
// Pure rules live in ../ribbon-logic.js; this file is the storybook renderer + animation.
import { signIn, onUser, player, settings, session, enterTestMode, mountTeacherModal, logAttempt } from '../shared.js?v=202612081554';
import {
  STAGES, STAGE_COUNT, SQUAD, stageById, stageMode, stageParts, partUnits,
  targetFor, lengthFor, fitOf, measureFeedback, starsFor, emptyProgress, stageStars, totalStars,
  isStageOpen, recordResult,
} from '../ribbon-logic.js?v=202612081554';
import { loadProgress, saveProgress } from '../ribbon-progress.js?v=202612081554';
import { audio } from './audio.js?v=202612081554';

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
  feedback: null,
  hintOn: false,
  busy: false,
  lang: 'zh',
  startedAt: 0,
  lastClear: null,
};
const spoken = new Set();

// ---------------------------------------------------------------- tiny DOM helper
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
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const t = (zh, en) => state.lang === 'zh' ? zh : en;
const axisZh = (a) => a === 'width' ? '闊度' : '高度';
const axisEn = (a) => a === 'width' ? 'width' : 'height';
const unitName = (u) => state.lang === 'zh' ? u.zh : u.en;
const imgEl = (src, cls = '', alt = '') => h('img', { src, class: cls, alt, draggable: 'false' });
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
  audio.lang = state.lang === 'zh' ? 'zh-HK' : 'en-US';
  const jump = params.get('stage');
  if (jump && testMode()) {
    const id = /^s?\d$/.test(jump) ? 's' + jump.replace('s', '') : jump;
    if (stageById(id)) { startStage(id); return; }
  }
  showMap();
}

function showMap() {
  state.screen = 'map';
  state.stageId = null;
  state.busy = false;
  state.lastClear = null;
  audio.stop();
  document.querySelectorAll('.rr-modal').forEach((m) => m.remove());
  const p = state.progress || emptyProgress();
  const squad = squadNow(p);
  const allOpen = unlock() || testMode();
  const firstOpen = STAGES.find((s) => stageOpen(s) && stageStars(p, s.id) === 0);
  const allDone = totalStars(p) === STAGE_COUNT * 3;

  const map = h('div', { class: 'rr-map' },
    h('header', { class: 'rr-map-head' },
      h('a', { class: 'rr-back', href: 'index.html', 'aria-label': '返回 Back' }, '⬅'),
      h('div', { class: 'rr-map-title' }, '🎀 Ribbon Rescue', h('small', {}, t('繩索救援 · 長度和距離', 'Ribbon Rescue · length & distance'))),
      h('div', { class: 'rr-total' }, '⭐ ', h('b', {}, totalStars(p)), `/${STAGE_COUNT * 3}`)),
    h('section', { class: 'rr-hero' },
      h('div', { class: 'rr-hero-copy' },
        h('h2', {}, allDone ? t('全部完成！', 'All clear!') : t('量一量，救出森林朋友！', 'Measure the gap. Rescue a friend!')),
        h('p', {}, allDone ? t('你救了所有森林朋友！', 'You rescued every forest friend!') : t('用同一個單位，由起點量到終點。', 'Use one unit, from the start marker to the end.'))),
      h('div', { class: 'rr-squad-strip' }, squad.map((a) => animalEl(a)))),
    !allOpen ? h('div', { class: 'rr-map-locknote' }, t('🔒 老師未開放。請老師在設定中開放遊戲。', '🔒 Your teacher has not opened this game yet.')) : null,
    h('section', { class: 'rr-howto' },
      h('h3', {}, t('怎樣玩？', 'How to play')),
      h('ol', {},
        h('li', {}, t('先用單位量一量小溪或崖邊。', 'Measure the stream or cliff with the unit.')),
        h('li', {}, t('再量三個物件，找出剛剛好的一個。', 'Measure the three objects and find the exact fit.')),
        h('li', {}, t('大家一起過橋或爬崖，救出新朋友！', 'Cross together and rescue a new friend!')))),
    h('div', { class: 'rr-trail' }, STAGES.map((st) => stageNode(st, p, firstOpen && firstOpen.id === st.id))),
    h('div', { class: 'rr-map-foot' }, t(`6 關 · 每關 3 顆星 · 已救 ${Math.max(0, squad.length - 1)} 位朋友`, `6 stages · 3 stars each · ${Math.max(0, squad.length - 1)} friends rescued`)));
  app().replaceChildren(map);
  map.scrollTop = 0;
}

function stageNode(st, p, isNext) {
  const open = stageOpen(st);
  const stars = stageStars(p, st.id);
  const part = stageParts(st)[0];
  const meta = st.id === 's5'
    ? t('選單位 · 闊度', 'Choose a unit · width')
    : st.id === 's6'
      ? t('高度 + 闊度 · 兩段', 'Height + width · two parts')
      : `${unitName(part.unit)} · ${part.axis === 'width' ? t('闊度', 'width') : t('高度', 'height')}`;
  return h('button', {
    class: 'rr-node' + (open ? '' : ' locked') + (stars ? ' done' : ''),
    disabled: !open,
    onclick: open ? () => startStage(st.id) : null,
    'aria-label': `${st.n}. ${st.zh} ${st.en}`,
  },
  h('div', { class: 'rr-node-badge' }, open ? st.n : '🔒'),
  h('div', { class: 'rr-node-icon' }, (() => { const u = partUnits(stageParts(st)[0]).find((x) => x.id === stageParts(st)[0].recommendedUnit) || partUnits(stageParts(st)[0])[0]; return imgEl(u.img, 'rr-node-icon-img', unitName(u)); })()),
  h('div', { class: 'rr-node-main' },
    h('div', { class: 'rr-node-name' }, `${st.n}. ${st.zh}`, h('small', {}, st.en)),
    h('div', { class: 'rr-node-meta' }, meta),
    h('div', { class: 'rr-node-stars' }, [0, 1, 2].map((i) => h('span', { class: i < stars ? '' : 'off' }, '★')))),
  h('div', { class: 'rr-node-go' }, !open ? '🔒' : stars ? t('再玩', 'PLAY') : isNext ? t('開始', 'START') : t('進入', 'GO')));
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

function renderStage() {
  const stage = currentStage();
  const part = currentPart();
  if (!stage || !part) { showMap(); return; }
  const parts = stageParts(stage);
  const header = h('header', { class: 'rr-stage-head' },
    h('button', { class: 'rr-back', onclick: () => { if (!state.busy) showMap(); }, 'aria-label': '返回 Back' }, '⬅'),
    h('div', { class: 'rr-stage-title' },
      h('b', {}, `${stage.n}. ${stage.zh}`),
      h('small', {}, stage.en)),
    h('div', { class: 'rr-part-pill' },
      parts.length > 1 ? t(`第 ${state.partIndex + 1}/${parts.length} 段`, `Part ${state.partIndex + 1}/${parts.length}`) : t('量一量', 'Measure')));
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
  const scene = h('div', { class: `rr-scene ${axis}` });
  scene.style.setProperty('--span', span);
  scene.style.setProperty('--unit', '30px');
  scene.append(
    imgEl('ribbon/assets/world/cloud1.png', 'rr-cloud-img cloud-a', ''),
    imgEl('ribbon/assets/world/cloud2.png', 'rr-cloud-img cloud-b', ''),
    imgEl('ribbon/assets/world/bush.png', 'rr-deco d1', ''),
    imgEl('ribbon/assets/world/cactus.png', 'rr-deco d2', ''),
    h('div', { class: 'rr-scene-label' },
      part.unitOptions && !state.selectedUnit
        ? `${t('先選單位', 'Choose a unit')} · ${t(axisZh(axis), axis)}`
        : [unitEl(unit, 'rr-label-unit'), ` ${unitName(unit)} · ${t(axisZh(axis), axis)}`]));

  if (axis === 'width') {
    scene.append(
      h('div', { class: 'rr-ground' }),
      h('div', { class: 'rr-start-platform' }),
      h('div', { class: 'rr-gap' }, h('div', { class: 'rr-rocks' }), measureLine(axis)),
      h('div', { class: 'rr-goal-platform' }),
      h('div', { class: 'rr-squad-zone' }, state.stageId ? stageSquadEls(stage) : null),
      goalWidth(stage),
      h('div', { class: 'rr-bridge' }));
  } else {
    scene.append(
      h('div', { class: 'rr-ground' }),
      h('div', { class: 'rr-cliff' }),
      h('div', { class: 'rr-top-ledge' }, goalTop(stage)),
      h('div', { class: 'rr-ground-line' }),
      measureLine(axis),
      h('div', { class: 'rr-squad-zone bottom' }, state.stageId ? stageSquadEls(stage) : null),
      h('div', { class: 'rr-bridge vertical' }));
  }
  return scene;
}

function measureLine(axis) {
  return h('div', { class: `rr-measure-line ${axis === 'height' ? 'vertical' : ''}` },
    h('span', { class: 'rr-marker start' }),
    h('div', { class: 'rr-placed' }),
    h('span', { class: 'rr-marker end' }));
}

function stageSquadEls(stage) {
  return stage.squadBefore.map((id, i) => {
    const el = animalEl(SQUAD[id]);
    el.style.animationDelay = `${i * 0.12}s`;
    return el;
  });
}

function goalFigure(stage) {
  return stage.rescue
    ? animalEl(stage.rescue)
    : imgEl('ribbon/assets/world/flagRed2.png', 'rr-goal-flag-img', t('終點', 'Goal'));
}

function goalWidth(stage) {
  const goal = stage.rescue;
  return h('div', { class: 'rr-goal-zone' },
    h('div', { class: 'rr-bubble' }, goal ? t('救我！', 'Rescue me!') : t('終點', 'Goal')),
    goalFigure(stage));
}

function goalTop(stage) {
  const goal = stage.rescue;
  return [
    h('div', { class: 'rr-bubble' }, goal ? t('救我！', 'Rescue me!') : t('終點', 'Goal')),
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
    cap = 52;
  } else {
    const ledge = scene.querySelector('.rr-top-ledge');
    const ground = scene.querySelector('.rr-ground-line');
    avail = ledge && ground
      ? Math.max(40, ground.getBoundingClientRect().top - ledge.getBoundingClientRect().bottom - 2)
      : scene.clientHeight * 0.7;
    cap = 72;
  }
  const unitPx = Math.max(10, Math.min(cap, avail / span));
  scene.style.setProperty('--unit', `${unitPx}px`);
  scene.style.setProperty('--span', span);
}

/** Size the candidate bench in real unit pixels; the objects and tracks share one unit size. */
function fitBench() {
  const bench = app().querySelector('.rr-bench');
  const panel = app().querySelector('.rr-bench-panel');
  const part = currentPart();
  if (!bench || !panel || !part) return;
  const unit = currentUnit() || fallbackUnit();
  const maxLen = Math.max(...part.candidates.map((c) => lengthFor(c, unit.id)));
  const vertical = part.axis === 'height';
  const narrow = panel.clientWidth < 720;
  const cardInner = panel.clientWidth / 3 - 24;
  const avail = vertical
    ? Math.max(30, cardInner - (narrow ? 50 : 42))
    : Math.max(120, panel.clientWidth - 150);
  const unitPx = vertical
    ? Math.max(5, Math.min(22, avail / maxLen))
    : Math.max(8, Math.min(30, avail / (maxLen + 2)));
  bench.style.setProperty('--bench-unit', `${unitPx}px`);
  bench.style.setProperty('--bench-visual', `${(maxLen + 1) * unitPx + 14}px`);
}

// ---------------------------------------------------------------- measuring the obstacle
function paintUnits() {
  const strip = app().querySelector('.rr-measure-line .rr-placed');
  if (!strip) return;
  const unit = currentUnit() || fallbackUnit();
  strip.replaceChildren(...Array.from({ length: state.placed }, () =>
    h('div', { class: `rr-unit s-${unit.id}` }, unitEl(unit))));
  strip.classList.toggle('over', state.placed > (targetFor(currentPart(), unit.id)));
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
  if (fb.type === 'short') return t(`還有 ${fb.diff} 個${unit.zh}的空隙。`, `${fb.diff} ${unit.en} gap left.`);
  return t(`超出了 ${fb.diff} 個${unit.zh}。`, `${fb.diff} ${unit.en} too many.`);
}

function renderMeasurePanel(stage, part) {
  const unit = currentUnit();
  if (!unit) return unitChoicePanel(part);
  const axis = part.axis;
  const placed = state.placed;
  const target = targetFor(part, unit.id);
  const fb = state.feedback;
  return h('div', { class: 'rr-panel' },
    h('div', { class: 'rr-instr' },
      t(`量一量${axisZh(axis)}：用${unit.zh}由起點排到終點。`, `Measure the ${axisEn(axis)}: place ${unit.en} from the start to the end.`),
      h('small', {}, unitEl(unit, 'rr-inline-unit'), ` ${t(`已放 ${placed} 個`, `${placed} placed`)}`)),
    h('div', { class: 'rr-feedback' + (fb && fb.exact ? ' good' : '') }, feedbackText(unit)),
    h('div', { class: 'rr-actions' },
      h('button', { class: 'rr-btn rr-btn-green', onclick: addUnit, disabled: placed >= target + MAX_EXTRA },
        unitEl(unit, 'rr-btn-unit'), t(`放一個${unit.zh}`, `Place a ${unit.en}`)),
      h('button', { class: 'rr-btn rr-btn-ghost', onclick: undoUnit, disabled: !placed }, t('↩ 拿走', '↩ Undo')),
      h('span', { class: 'rr-spacer' }),
      h('button', { class: 'rr-btn rr-btn-hint', onclick: showHint }, t('💡 提示', '💡 Hint')),
      h('button', { class: 'rr-btn rr-btn-primary', onclick: doneMeasure, disabled: !placed }, t('✓ 量好了', '✓ Done')),
      part.unitOptions ? h('button', { class: 'rr-btn rr-btn-ghost rr-btn-sm', onclick: changeUnit }, t('更換單位', 'Change unit')) : null),
    state.hintOn ? h('div', { class: 'rr-hint-text' }, t(part.hint.zh, part.hint.en)) : null);
}

function unitChoicePanel(part) {
  return h('div', { class: 'rr-panel' },
    h('div', { class: 'rr-instr' },
      t('先選一個單位。', 'Choose a unit first.'),
      h('small', {}, t('短小的單位適合小物件；長的單位適合大空隙。', 'Small units suit small objects; long units suit wide gaps.'))),
    h('div', { class: 'rr-unit-choice' }, part.unitOptions.map((u) => h('button', {
      class: 'rr-choice' + (state.selectedUnit === u.id ? ' on' : ''),
      onclick: () => chooseUnit(u.id),
    },
    h('div', { class: 'rr-choice-head' }, unitEl(u, 'rr-choice-img'), h('b', {}, u.zh)),
    h('small', {}, u.en),
    h('div', { class: 'rr-mini-row' }, Array.from({ length: 4 }, () => unitEl(u, 'rr-choice-mini')))))),
    h('div', { class: 'rr-hint-text' }, t('想數少一點？選長積木。', 'Want to count less? Choose the long block.')));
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
  if (!part || !unit) return;
  const target = targetFor(part, unit.id);
  if (state.placed >= target + MAX_EXTRA) return;
  state.placed++;
  state.feedback = null;
  paintUnits();
  setPanel(renderMeasurePanel(currentStage(), part));
  audio.place();
}

function undoUnit() {
  if (!state.placed) return;
  state.placed--;
  state.feedback = null;
  paintUnits();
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
    showSceneNote(t('量得剛剛好！', 'Exact!'));
    return;
  }
  state.retries++;
  state.feedback = { type: fb.short ? 'short' : 'long', diff: Math.abs(fb.diff) };
  audio.fail();
  setPanel(renderMeasurePanel(currentStage(), part));
  showSceneNote(axisZh(part.axis) === '闊度' ? t('再量一次', 'Measure again') : t('再量一次', 'Measure again'), true);
}

// ---------------------------------------------------------------- measuring the three candidates
// The three objects are on one bench, left/bottom aligned. The child taps a track to lay the same unit
// along the object; the track count is the measurement. No "measure" button and no automatic length.
function renderChoosePanel(stage, part) {
  const unit = currentUnit() || fallbackUnit();
  const fb = state.feedback;
  const allMeasured = part.candidates.every((c) => state.measured[c.id] === lengthFor(c, unit.id));
  return h('div', { class: 'rr-panel rr-bench-panel' },
    h('div', { class: 'rr-instr' },
      t('量一量三個物件，選出剛剛好的一個。', 'Measure all three objects; choose the exact fit.'),
      h('small', {}, t('點物件的量尺，把單位放上去。', 'Tap an object\'s track to lay the unit on it.'))),
    h('div', { class: 'rr-feedback' + (fb && fb.exact ? ' good' : '') }, feedbackText(unit)),
    h('div', { class: 'rr-tray' },
      h('div', { class: 'rr-tray-piece' }, unitEl(unit, 'rr-tray-img')),
      h('div', { class: 'rr-tray-copy' }, h('b', {}, t('單位 Unit', 'Unit')), h('small', {}, unitName(unit)))),
    h('div', { class: `rr-bench ${part.axis}` }, orderedCandidates(part).map((c) => benchRow(c, unit, part.axis))),
    h('div', { class: 'rr-actions' },
      h('button', { class: 'rr-btn rr-btn-hint', onclick: showChooseHint }, t('💡 提示', '💡 Hint')),
      h('div', { class: 'rr-spacer' }),
      allMeasured ? h('span', { class: 'rr-small-note' }, t('三個都量好了，選一個吧！', 'All three measured — choose one!')) : null));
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
  const units = Array.from({ length: placed }, () => h('span', { class: 'rr-track-unit' }, unitEl(unit, 'rr-track-img')));
  const row = h('div', { class: `rr-bench-row${measured ? ' measured' : ''}`, 'data-cand': c.id },
    h('div', {
      class: 'rr-bench-visual',
      onclick: (e) => { if (!e.target.closest('.rr-track')) placeOnTrack(c); },
    },
      h('div', { class: 'rr-bench-obj' }, imgEl(c.img, 'rr-obj-img', c.en)),
      h('div', { class: 'rr-bench-track' },
        h('button', {
          class: 'rr-track', type: 'button',
          onclick: () => placeOnTrack(c),
          disabled: placed >= len + 1,
          'aria-label': t(`在${c.zh}的量尺上放一個單位`, `Place a unit on the ${c.en} track`),
        },
        h('span', { class: 'rr-track-units' }, units),
        h('span', { class: 'rr-track-mark start' }),
        h('span', { class: 'rr-track-mark end' }),
        h('span', { class: 'rr-track-count' }, `${placed}`)))),
    h('div', { class: 'rr-bench-info' },
      h('div', { class: 'rr-bench-name' }, c.zh, h('small', {}, c.en)),
      h('div', { class: 'rr-track-actions' },
        h('button', { class: 'rr-btn rr-btn-ghost rr-btn-sm', onclick: () => undoOnTrack(c), disabled: !placed, 'aria-label': '拿走一個' }, '↩'),
        h('button', { class: 'rr-btn rr-btn-green rr-btn-sm', onclick: () => chooseCandidate(c), disabled: !measured }, t('用這個', 'Use this')))));
  row.style.setProperty('--len', len);
  return row;
}

function placeOnTrack(c) {
  const unit = currentUnit() || fallbackUnit();
  const len = lengthFor(c, unit.id);
  const placed = state.measured[c.id] || 0;
  if (placed >= len + 1) return;
  state.measured[c.id] = placed + 1;
  state.feedback = null;
  audio.place();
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
  showSceneNote(t(`${len} 個，${fb.short ? '太短' : '太長'}了`, `${len} units — ${fb.short ? 'too short' : 'too long'}`), true);
}

function showChooseHint() {
  const part = currentPart();
  if (!part) return;
  state.hints++;
  audio.tick();
  setPanel(renderChoosePanel(currentStage(), part));
  fitBench();
  const note = h('div', { class: 'rr-hint-text' }, t(part.hint.zh, part.hint.en));
  app().querySelector('.rr-panel')?.append(note);
}

// ---------------------------------------------------------------- traverse
function renderTraversePanel() {
  return h('div', { class: 'rr-panel' },
    h('div', { class: 'rr-instr' }, t('出發！', 'Go!')),
    h('div', { class: 'rr-feedback good' }, t('量得剛剛好，大家出發！', 'Exact fit — everyone, go!')),
    h('div', { class: 'rr-small-note' }, t('大家一起過橋／爬崖……', 'The whole squad is crossing…')));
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
  if (bridge) {
    bridge.replaceChildren(state.selectedCandidate
      ? h('span', { class: 'rr-bridge-icon' }, imgEl(state.selectedCandidate.img, 'rr-bridge-img', state.selectedCandidate.en))
      : '');
  }
  if (axis === 'width') {
    const gap = scene.querySelector('.rr-gap');
    if (bridge && gap) bridge.style.width = `${gap.clientWidth + 16}px`;
  } else {
    const cliff = scene.querySelector('.rr-cliff');
    if (bridge && cliff) bridge.style.height = `${cliff.clientHeight * 0.92}px`;
  }
  audio.success();
  await sleep(520);
  if (state.screen !== 'stage' || state.stageId !== stage.id) { state.busy = false; return; }
  const less = document.documentElement.classList.contains('less-motion');
  const animals = [...scene.querySelectorAll('.rr-squad-zone .rr-animal')];
  const goal = scene.querySelector(axis === 'width' ? '.rr-goal-zone' : '.rr-top-ledge');
  const gRect = goal ? goal.getBoundingClientRect() : null;
  for (let i = 0; i < animals.length; i++) {
    if (state.screen !== 'stage' || state.stageId !== stage.id) { state.busy = false; return; }
    const a = animals[i];
    const r = a.getBoundingClientRect();
    a.classList.add(axis === 'width' ? 'walk' : 'climb');
    audio.climb();
    if (!less && gRect && a.animate) {
      const goalY = gRect.top + gRect.height * (axis === 'width' ? 0.42 : 0.62);
      let frames;
      let duration;
      if (axis === 'height') {
        // Walk to the foot of the ladder first, then climb it.
        const bRect = bridge?.getBoundingClientRect();
        const dx = (bRect ? bRect.left + bRect.width / 2 : r.left + r.width / 2) - (r.left + r.width / 2);
        const dy = goalY - (r.top + r.height / 2);
        const steps = Math.max(8, Math.min(18, Math.round((Math.abs(dx) + Math.abs(dy)) / 24)));
        const base = 0.38;
        frames = Array.from({ length: steps + 1 }, (_, n) => {
          const p = n / steps;
          const done = n === steps;
          let x, y, lean;
          if (p <= base) {
            x = dx * (p / base);
            y = done ? 0 : n % 2 ? -6 : 0;
            lean = done ? 0 : n % 2 ? 4 : -4;
          } else {
            x = dx + (done ? 0 : n % 2 ? 5 : -5);
            y = dy * ((p - base) / (1 - base));
            lean = done ? 0 : n % 2 ? -3 : 3;
          }
          return { offset: p, transform: `translate(${x}px, ${y}px) rotate(${lean}deg)` };
        });
        duration = Math.max(950, Math.min(1400, (Math.abs(dx) + Math.abs(dy)) * 4));
      } else {
        const dx = gRect.left + gRect.width / 2 - (r.left + r.width / 2);
        const dy = goalY - (r.top + r.height / 2);
        const steps = Math.max(6, Math.min(16, Math.round(Math.hypot(dx, dy) / 24)));
        frames = Array.from({ length: steps + 1 }, (_, n) => {
          const p = n / steps;
          const hop = n === steps ? 0 : n % 2 ? -7 : 0;
          const lean = n === steps ? 0 : n % 2 ? 4 : -4;
          return { offset: p, transform: `translate(${dx * p}px, ${dy * p + hop}px) rotate(${lean}deg)` };
        });
        duration = Math.max(720, Math.min(1100, Math.abs(dx) * 4.2));
      }
      const anim = a.animate(frames, {
        duration, delay: i * 140, easing: 'linear', fill: 'forwards',
      });
      await anim.finished.catch(() => {});
    } else {
      await sleep(180);
    }
    a.classList.remove('walk', 'climb');
  }
  const goalAnimal = goal?.querySelector('.rr-animal');
  if (goalAnimal) { goalAnimal.classList.add('cheer'); goalAnimal.style.animationIterationCount = '2'; }
  if (stage.rescue) showSceneNote(t(`救到${stage.rescue.zh}了！`, `You rescued the ${stage.rescue.en}!`));
  audio.success();
  await sleep(720);
  if (state.screen !== 'stage' || state.stageId !== stage.id) { state.busy = false; return; }
  state.busy = false;
  if (state.partIndex < stageParts(stage).length - 1) {
    state.partIndex++;
    resetPart();
    audio.pop();
    renderStage();
    showSceneNote(t('第二段！', 'Part 2!'));
    return;
  }
  finishStage();
}

// ---------------------------------------------------------------- clear
function finishStage() {
  const stage = currentStage();
  if (!stage) return;
  const stars = starsFor({ exact: true, hints: state.hints, retries: state.retries });
  state.progress = recordResult(state.progress || emptyProgress(), stage.id, stars);
  if (!testMode()) saveProgress(player.uid, state.progress);
  logAttempt({
    game: 'ribbon', mode: stageMode(stage.id), kind: 'level', stars,
    mistakes: state.retries, durationSec: Math.max(1, Math.round((Date.now() - state.startedAt) / 1000)),
  });
  state.screen = 'clear';
  state.lastClear = { stage, stars };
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
  const next = nextStage(stage);
  const nextOpen = next && isStageOpen(state.progress, next.id, unlock(), testMode());
  const card = h('div', { class: 'rr-modal-card' },
    h('h2', {}, rescue ? t(`救到${rescue.zh}了！`, `You rescued the ${rescue.en}!`) : t('山頂大橋完成！', 'Summit Bridge complete!')),
    h('p', {}, t('你量得剛剛好，大家一起過來了。', 'You measured it exactly, and the whole squad made it across.')),
    h('div', { class: 'rr-stars' }, [0, 1, 2].map((i) => h('span', { class: 'rr-star' }, '★'))),
    h('div', { class: 'rr-recap' }, recapText(stage)),
    h('div', { class: 'rr-parade' }, squadAfter(stage).map((a) => animalEl(a))),
    testMode() ? h('div', { class: 'rr-test-note' }, '🧪 測試模式：不會儲存 Test mode: not saved') : null,
    h('div', { class: 'rr-modal-btns' },
      h('button', { class: 'rr-btn rr-btn-ghost', onclick: () => { modal.remove(); showMap(); } }, t('🗺️ 地圖', '🗺️ Map')),
      h('button', { class: 'rr-btn rr-btn-ghost', onclick: () => { modal.remove(); startStage(stage.id); } }, t('🔁 再玩', '🔁 Replay')),
      nextOpen ? h('button', { class: 'rr-btn rr-btn-primary', onclick: () => { modal.remove(); startStage(next.id); } }, t('下一關 ▶', 'Next ▶')) : null));
  const modal = h('div', { class: 'rr-modal' }, card);
  document.body.append(modal);
  const starEls = [...card.querySelectorAll('.rr-star')];
  starEls.forEach((el, i) => {
    if (i < stars) setTimeout(() => { el.classList.add('on'); audio.star(i); }, 320 + i * 320);
  });
}

// ---------------------------------------------------------------- effects
function confetti(n = 40) {
  if (document.documentElement.classList.contains('less-motion')) return;
  const layer = h('div', { class: 'rr-confetti' });
  const colours = ['#ffd43b', '#ff6b9d', '#51cf66', '#74c0fc', '#ff922b', '#b197fc', '#fff9e8'];
  for (let i = 0; i < n; i++) {
    const c = h('i');
    c.style.left = `${8 + Math.random() * 84}%`;
    c.style.background = colours[i % colours.length];
    c.style.setProperty('--dx', `${Math.round(Math.random() * 320 - 160)}px`);
    c.style.setProperty('--rot', `${Math.round(240 + Math.random() * 540)}deg`);
    c.style.animationDuration = `${1.8 + Math.random() * 1.4}s`;
    c.style.animationDelay = `${Math.random() * 0.5}s`;
    c.style.borderRadius = Math.random() < 0.35 ? '50%' : '2px';
    layer.append(c);
  }
  document.body.append(layer);
  setTimeout(() => layer.remove(), 3800);
}

function showSceneNote(text, bad = false) {
  const scene = app().querySelector('.rr-scene');
  if (!scene) return;
  const note = h('div', { class: 'rr-scene-note' + (bad ? ' bad' : '') }, text);
  scene.append(note);
  setTimeout(() => note.remove(), 1100);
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
  else if (state.screen === 'clear' && state.lastClear) {
    document.querySelectorAll('.rr-modal').forEach((m) => m.remove());
    renderClear(state.lastClear.stage, state.lastClear.stars);
  }
});
document.addEventListener('pointerdown', () => audio.unlock(), { passive: true });
window.addEventListener('resize', () => { if (state.screen === 'stage') fitScene(); });
mountTeacherModal(() => {
  if (state.screen === 'map') showMap();
  document.documentElement.classList.toggle('less-motion', !!settings.lessMotion);
});
window.__ribbon = { state, startStage, showMap, audio, get progress() { return state.progress; } };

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
