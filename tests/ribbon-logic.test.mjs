import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  STAGES, STAGE_COUNT, SQUAD, PRAISE, RETRY,
  stageById, stageMode, stageParts, partUnits, targetFor, lengthFor,
  fitOf, measureFeedback, starsFor, emptyProgress, stageStars, totalStars,
  isStageOpen, recordResult, mergeProgress,
  RUSH_KINDS, isRushOpen, rushKindFor, genRushQuestion, checkRushAnswer,
} from '../ribbon-logic.js';

const ids = ['s1', 's2', 's3', 's4', 's5', 's6'];
const unitIds = (part) => partUnits(part).map((u) => u.id);

test('six stages with the unit 1M1 curriculum', () => {
  assert.equal(STAGE_COUNT, 6);
  assert.deepEqual(STAGES.map((s) => s.id), ids);
  assert.deepEqual(STAGES.map((s) => s.n), [1, 2, 3, 4, 5, 6]);
  for (const s of STAGES) {
    assert.ok(s.zh && s.en, s.id + ' name');
    assert.equal(typeof s.axis, 'string');
    assert.ok(['width', 'height'].includes(s.axis), s.id + ' axis');
    assert.ok(Array.isArray(stageParts(s)) && stageParts(s).length >= 1, s.id + ' parts');
    assert.ok(Array.isArray(s.squadBefore), s.id + ' squadBefore');
  }
  assert.deepEqual(STAGES.map((s) => s.axis), ['width', 'height', 'width', 'height', 'width', 'height']);
  assert.deepEqual(STAGES.map((s) => s.rescue && s.rescue.id), ['dog', 'parrot', 'panda', 'owl', 'sloth', null]);
  assert.deepEqual(STAGES.map((s) => stageParts(s).length), [1, 1, 1, 1, 1, 2]);

  const targets = STAGES.slice(0, 4).map((s) => targetFor(s.parts[0], unitIds(s.parts[0])[0]));
  assert.deepEqual(targets, [3, 4, 5, 5]);
  assert.deepEqual(unitIds(STAGES[0].parts[0]), ['clip']);
  assert.deepEqual(unitIds(STAGES[1].parts[0]), ['block']);
  assert.deepEqual(unitIds(STAGES[2].parts[0]), ['eraser']);
  assert.deepEqual(unitIds(STAGES[3].parts[0]), ['coin']);
  assert.deepEqual(unitIds(STAGES[4].parts[0]), ['tinyClip', 'longBlock']);
  for (const s of STAGES.slice(0, 5)) assert.equal(s.parts[0].candidates.length, 3);
  assert.deepEqual(STAGES[5].parts.map((p) => targetFor(p, 'block')), [4, 5]);
  assert.deepEqual(unitIds(STAGES[5].parts[0]), ['block']);
  assert.deepEqual(unitIds(STAGES[5].parts[1]), ['block']);
});

test('every part has exactly one exact fit for every available unit', () => {
  for (const s of STAGES) for (const part of stageParts(s)) {
    for (const uid of unitIds(part)) {
      const target = targetFor(part, uid);
      assert.ok(Number.isInteger(target) && target > 0, `${s.id}/${uid} target`);
      const exact = part.candidates.filter((c) => lengthFor(c, uid) === target);
      assert.equal(exact.length, 1, `${s.id}/${uid} one exact candidate`);
      const others = part.candidates.filter((c) => c !== exact[0]).map((c) => lengthFor(c, uid));
      assert.ok(others.every((l) => l !== target), `${s.id}/${uid} no second exact`);
    }
  }
  const s5 = STAGES[4].parts[0];
  assert.equal(s5.recommendedUnit, 'longBlock');
  assert.ok(unitIds(s5).includes(s5.recommendedUnit));
  assert.deepEqual(s5.targets, { tinyClip: 12, longBlock: 6 });
  const exactBoth = s5.candidates.find((c) => lengthFor(c, 'tinyClip') === 12);
  assert.equal(lengthFor(exactBoth, 'longBlock'), 6);
});

test('bilingual hint and recap on every part', () => {
  for (const s of STAGES) for (const part of stageParts(s)) {
    for (const key of ['hint', 'recap']) {
      assert.ok(part[key] && part[key].zh && part[key].en, `${s.id} ${key}`);
    }
  }
});

test('stageById and stageMode', () => {
  for (const [i, id] of ids.entries()) {
    assert.equal(stageById(id), STAGES[i]);
    assert.equal(stageMode(id), 'ribbonS' + (i + 1));
  }
  assert.equal(stageById('s7'), null);
  assert.equal(stageMode('s7'), null);
});

test('stageParts is always an array', () => {
  for (const s of STAGES) assert.ok(Array.isArray(stageParts(s)));
  assert.deepEqual(stageParts({ parts: [{ axis: 'width' }] }).length, 1);
});

test('fitOf and measureFeedback', () => {
  assert.deepEqual(fitOf(3, 3), { exact: true, short: false, long: false, diff: 0 });
  assert.deepEqual(fitOf(3, 2), { exact: false, short: true, long: false, diff: 1 });
  assert.deepEqual(fitOf(3, 5), { exact: false, short: false, long: true, diff: -2 });
  assert.deepEqual(measureFeedback(5, 5), fitOf(5, 5));
  assert.deepEqual(measureFeedback(5, 3), fitOf(5, 3));
  assert.deepEqual(measureFeedback(5, 7), fitOf(5, 7));
  for (const [t, l] of [[1, 1], [4, 0], [0, 4], [7, 2]]) {
    const f = fitOf(t, l);
    assert.equal(f.exact, l === t);
    assert.equal(f.short, l < t);
    assert.equal(f.long, l > t);
    assert.equal(f.diff, t - l);
    assert.deepEqual(measureFeedback(t, l), f);
  }
});

test('starsFor boundaries', () => {
  assert.equal(starsFor({ exact: false }), 0);
  assert.equal(starsFor({ exact: false, hints: 0, retries: 0 }), 0);
  assert.equal(starsFor({ exact: true }), 3);
  assert.equal(starsFor({ exact: true, hints: 0, retries: 0 }), 3);
  assert.equal(starsFor({ exact: true, hints: 1, retries: 0 }), 2);
  assert.equal(starsFor({ exact: true, hints: 0, retries: 1 }), 2);
  assert.equal(starsFor({ exact: true, hints: 1, retries: 1 }), 2);
  assert.equal(starsFor({ exact: true, hints: 2, retries: 0 }), 2);
  assert.equal(starsFor({ exact: true, hints: 0, retries: 2 }), 2);
  assert.equal(starsFor({ exact: true, hints: 2, retries: 1 }), 1);
  assert.equal(starsFor({ exact: true, hints: 3, retries: 0 }), 1);
  assert.equal(starsFor({ exact: true, hints: 9, retries: 9 }), 1);
  assert.equal(starsFor({ exact: true, hints: undefined, retries: undefined }), 3);
});

test('isStageOpen: locked setting, teacher key, sequential unlock, test mode', () => {
  const p = emptyProgress();
  assert.ok(!isStageOpen(p, 's1', false, false), 'setting off locks everything');
  assert.ok(!isStageOpen(p, 's2', false, false));
  assert.ok(isStageOpen(p, 's1', true, false), 'stage 1 always open when unlocked');
  assert.ok(isStageOpen(p, 's1', {}, false), 'any truthy unlock');
  assert.ok(!isStageOpen(p, 's2', true, false), 'stage 2 locked with no stars');
  assert.ok(!isStageOpen(p, 's6', true, false));
  for (const id of ids) assert.ok(isStageOpen(p, id, false, true), 'test mode opens all');
  let q = recordResult(p, 's1', 1);
  assert.ok(isStageOpen(q, 's2', true, false));
  assert.ok(!isStageOpen(q, 's3', true, false), 'only the next stage opens');
  q = recordResult(q, 's2', 2);
  assert.ok(isStageOpen(q, 's3', true, false));
  assert.ok(!isStageOpen(q, 's4', true, false));
  assert.equal(stageStars(q, 's1'), 1);
  assert.ok(!isStageOpen(q, 's3', false, false), 'unlock off still wins over progress');
});

test('recordResult keeps the best stars and counts plays', () => {
  let p = emptyProgress();
  assert.deepEqual(p, { stars: {}, plays: 0 });
  p = recordResult(p, 's1', 2);
  assert.deepEqual(p, { stars: { s1: 2 }, plays: 1 });
  p = recordResult(p, 's1', 1);
  assert.deepEqual(p, { stars: { s1: 2 }, plays: 2 }, 'worse run does not lower stars');
  p = recordResult(p, 's1', 3);
  assert.deepEqual(p, { stars: { s1: 3 }, plays: 3 });
  const source = { stars: { s1: 1 }, plays: 4 };
  const next = recordResult(source, 's1', 0);
  assert.deepEqual(source, { stars: { s1: 1 }, plays: 4 }, 'does not mutate input');
  assert.deepEqual(next, { stars: { s1: 1 }, plays: 5 });
  assert.deepEqual(recordResult(null, 's2', 2), { stars: { s2: 2 }, plays: 1 });
});

test('mergeProgress keeps the best of both, empty values safe', () => {
  assert.deepEqual(mergeProgress(null, null), emptyProgress());
  assert.deepEqual(mergeProgress(undefined, { stars: { s1: 2 }, plays: 3 }), { stars: { s1: 2 }, plays: 3 });
  assert.deepEqual(mergeProgress({ stars: { s1: 2 }, plays: 3 }, undefined), { stars: { s1: 2 }, plays: 3 });
  assert.deepEqual(
    mergeProgress({ stars: { s1: 3, s2: 1 }, plays: 4 }, { stars: { s2: 2, s3: 3 }, plays: 2 }),
    { stars: { s1: 3, s2: 2, s3: 3 }, plays: 4 },
  );
  assert.deepEqual(mergeProgress({}, {}), { stars: {}, plays: 0 });
});

test('stageStars, totalStars, PRAISE and RETRY', () => {
  assert.equal(stageStars(emptyProgress(), 's1'), 0);
  assert.equal(stageStars(null, 's1'), 0);
  assert.equal(stageStars({ stars: { s1: 2 } }, 's1'), 2);
  assert.equal(totalStars(emptyProgress()), 0);
  assert.equal(totalStars(mergeProgress(
    { stars: { s1: 3, s2: 2 } },
    { stars: { s3: 1, s1: 1 } },
  )), 6);
  assert.ok(Array.isArray(PRAISE) && PRAISE.length > 0 && PRAISE.every((s) => typeof s === 'string' && s));
  assert.ok(Array.isArray(RETRY) && RETRY.length > 0 && RETRY.every((s) => typeof s === 'string' && s));
});

test('squad progression chains rescue into the next stage', () => {
  assert.deepEqual(Object.keys(SQUAD), ['rabbit', 'dog', 'parrot', 'panda', 'owl', 'sloth']);
  for (const [id, member] of Object.entries(SQUAD)) {
    assert.equal(member.id, id);
    assert.ok(member.zh && member.en && member.img, id);
  }
  assert.deepEqual(STAGES[0].squadBefore, ['rabbit']);
  for (let i = 0; i < STAGES.length - 1; i++) {
    const next = STAGES[i + 1];
    assert.deepEqual(
      [...STAGES[i].squadBefore, STAGES[i].rescue.id],
      next.squadBefore,
      `${STAGES[i].id} rescue joins ${next.id}`,
    );
  }
  assert.equal(STAGES[5].rescue, null);
  assert.deepEqual(STAGES[5].squadBefore, ['rabbit', 'dog', 'parrot', 'panda', 'owl', 'sloth']);
  assert.equal(STAGES[5].squadBefore.length, Object.keys(SQUAD).length);
});

test('candidate ids are unique in each part and lengths are positive integers', () => {
  for (const s of STAGES) for (const part of stageParts(s)) {
    const seen = new Set();
    for (const c of part.candidates) {
      assert.ok(c.id && !seen.has(c.id), `${s.id} duplicate ${c.id}`);
      seen.add(c.id);
      assert.ok(c.zh && c.en && c.img, `${s.id}/${c.id} labels`);
      for (const uid of unitIds(part)) {
        const len = lengthFor(c, uid);
        assert.ok(Number.isInteger(len) && len > 0, `${s.id}/${c.id}/${uid} length ${len}`);
      }
      if (!c.lengths) assert.ok(Number.isInteger(c.length) && c.length > 0, `${s.id}/${c.id} length`);
    }
  }
});

test('isRushOpen unlocks only after Stage 6 is cleared (unless testMode)', () => {
  const p0 = emptyProgress();
  assert.ok(!isRushOpen(p0, false, false));
  assert.ok(!isRushOpen(p0, true, false));
  const p5 = recordResult(recordResult(p0, 's1', 3), 's5', 3);
  assert.ok(!isRushOpen(p5, true, false), 'clearing stages 1-5 is not enough');
  const p6 = recordResult(p5, 's6', 1);
  assert.ok(isRushOpen(p6, true, false), 'Stage 6 >= 1 star unlocks Rush');
  assert.ok(!isRushOpen(p6, false, false), 'teacher unlock off still locks Rush');
  assert.ok(isRushOpen(p0, false, true), 'testMode opens Rush');
});

test('rushKindFor evenly distributes all 6 types in every 6-question block with zero back-to-back repeats', () => {
  for (const seed of [1, 7, 42, 999]) {
    let prev = null;
    for (let block = 0; block < 4; block++) {
      const seen = [];
      for (let pos = 0; pos < RUSH_KINDS.length; pos++) {
        const k = rushKindFor(seed, block * RUSH_KINDS.length + pos);
        assert.notEqual(k, prev, `seed ${seed} no immediate repeat at ${block}:${pos}`);
        prev = k;
        seen.push(k);
      }
      assert.deepEqual(seen.slice().sort(), RUSH_KINDS.slice().sort(), `block ${block} has each type once`);
    }
  }
});

test('genRushQuestion produces valid questions and checkRushAnswer validates accurately', () => {
  for (let i = 0; i < 30; i++) {
    const q = genRushQuestion(77, i);
    assert.ok(RUSH_KINDS.includes(q.kind));
    assert.ok(q.prompt && q.prompt.zh && q.prompt.en);
    assert.ok(checkRushAnswer(q, q.answer), `${q.kind} accepts its own answer`);
    if (q.kind === 'heights' && q.pickCount === 2) {
      assert.ok(checkRushAnswer(q, q.answer.slice().reverse()), 'same-height pair accepts either order');
      assert.ok(!checkRushAnswer(q, [q.answer[0]]), 'rejects single pick');
    }
    if (q.kind === 'order') {
      assert.equal(q.answer.length, 3);
      assert.ok(!checkRushAnswer(q, q.answer.slice().reverse()), 'order is strict');
    }
    if (q.options) {
      assert.ok(q.options.some((o) => o.id === q.answer), `${q.kind} answer exists in options`);
      const wrong = q.options.find((o) => o.id !== q.answer);
      assert.ok(!checkRushAnswer(q, wrong.id), `${q.kind} rejects wrong option`);
    }
  }
});
