// 山登り（journey.js）と、その保存（store.js）のテスト（node --test tests/）
// 作成者: KENTA SHINKAWA
import { test, describe, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { COURSES } from '../js/data.js';
import {
  MOUNTAINS, STEPS_PER_LAP, MILESTONES, journeyState, summitBetween, milestoneAt, summitCounts,
  heightText, localDateKey, cleanDays, cleanSteps,
} from '../js/journey.js';
import { mountainSvg, trailPoints, SHAPE_IDS } from '../js/mountain.js';
import {
  getJourney, recordSession, getHistory, getLength, getSettings, saveSettings, resetAll,
  _setStorageForTest, STORAGE_KEY, SCHEMA_VERSION,
} from '../js/store.js';

function fakeStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    map,
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, String(v)); },
    removeItem: (k) => { map.delete(k); },
  };
}
const results = (correct, total = 10) => Array.from({ length: total }, (_, i) => i < correct);
const saved = (s) => JSON.parse(s.getItem(STORAGE_KEY));
const at = (n) => { const s = journeyState(n); return [s.lap, s.mountain.name, s.stepInMountain, s.stepsNeeded]; };

let storage;

// ---- 山の一覧 ----
test('山の一覧: 日本17座＝86歩、世界9座＝86歩、合計26座・172歩。低い順', () => {
  const japan = MOUNTAINS.filter((m) => m.region === 'japan');
  const world = MOUNTAINS.filter((m) => m.region === 'world');
  assert.equal(japan.length, 17);
  assert.equal(world.length, 9);
  assert.equal(japan.reduce((a, m) => a + m.steps, 0), 86);
  assert.equal(world.reduce((a, m) => a + m.steps, 0), 86);
  assert.equal(STEPS_PER_LAP, 172);
  assert.deepEqual(MOUNTAINS.map((m) => `${m.name}${m.height}:${m.steps}`), [
    '天保山4.5:1', '茶臼山26:2', '箕面山355:2', '二上山517:3', '生駒山642:3', '妙見山660:3', '比叡山848:4', '岩湧山897:4',
    '六甲山931:4', '大和葛城山959:5', '金剛山1125:5', '伊吹山1377:6', '大山1729:7', '石鎚山1982:8', '白山2702:9',
    '立山3015:10', '富士山3776:10',
    '玉山3952:8', 'キナバル山4095:8', 'マッターホルン4478:8', 'モンブラン4806:8', 'キリマンジャロ5895:10', 'デナリ6190:10',
    'アコンカグア6961:10', 'K28611:12', 'エベレスト8849:12',
  ]);
  for (let i = 1; i < MOUNTAINS.length; i++) assert.ok(MOUNTAINS[i].height > MOUNTAINS[i - 1].height);
  assert.equal(MOUNTAINS.findIndex((m) => m.region === 'world'), 17, '日本の山が先、世界の山が後');
  assert.equal(new Set(MOUNTAINS.map((m) => m.id)).size, MOUNTAINS.length);
  assert.equal(heightText(MOUNTAINS[0]), '4.5m');
  assert.equal(heightText(MOUNTAINS[16]), '3776m');
});

// ---- 歩数 → 山 ----
test('歩数と山: 境界（0歩・1歩・3歩・5歩・途中）', () => {
  assert.deepEqual(at(0), [1, '天保山', 0, 1]);
  assert.deepEqual(at(1), [1, '茶臼山', 0, 2], '1歩＝天保山に登頂して、茶臼山のふもとへ');
  assert.deepEqual(at(2), [1, '茶臼山', 1, 2]);
  assert.deepEqual(at(3), [1, '箕面山', 0, 2], '3歩＝茶臼山に登頂');
  assert.deepEqual(at(5), [1, '二上山', 0, 3], '5歩＝箕面山に登頂');
  assert.deepEqual(at(8), [1, '生駒山', 0, 3]);
  assert.deepEqual(at(10), [1, '生駒山', 2, 3]);
  const s = journeyState(10);
  assert.equal(s.stepsLeft, 1);
  assert.equal(s.summitsTotal, 4);
  assert.equal(s.mountainIndex, 4);
  assert.equal(s.totalSteps, 10);
});

test('歩数と山: 富士山（76〜85歩）→ 86歩で登頂して世界の山へ → 172歩でエベレスト登頂、2周目へ', () => {
  assert.deepEqual(at(75), [1, '立山', 9, 10]);
  assert.deepEqual(at(76), [1, '富士山', 0, 10]);
  assert.deepEqual(at(85), [1, '富士山', 9, 10]);
  assert.deepEqual(at(86), [1, '玉山', 0, 8], '富士山のあとは2周目ではなく世界の山');
  assert.equal(journeyState(86).lap, 1);
  assert.equal(journeyState(86).summitsTotal, 17);
  assert.deepEqual(at(160), [1, 'エベレスト', 0, 12]);
  assert.deepEqual(at(171), [1, 'エベレスト', 11, 12]);
  assert.deepEqual(at(172), [2, '天保山', 0, 1], '172歩＝エベレスト登頂→2周目');
  assert.equal(journeyState(172).summitsTotal, 26);
  assert.deepEqual(at(173), [2, '茶臼山', 0, 2]);
  assert.equal(journeyState(173).summitsTotal, 27, '登った山は周回をまたいで累積');
  assert.deepEqual(at(344), [3, '天保山', 0, 1]);
});

test('歩数と山: すべての歩数で、位置がつながっている（1周半）', () => {
  let prev = journeyState(0);
  for (let n = 1; n <= 260; n++) {
    const s = journeyState(n);
    assert.ok(s.stepInMountain >= 0 && s.stepInMountain < s.stepsNeeded, `n=${n}`);
    assert.equal(s.stepsLeft, s.stepsNeeded - s.stepInMountain);
    const top = summitBetween(prev, s);
    if (top) {
      assert.equal(s.stepInMountain, 0, `n=${n}`);
      assert.equal(prev.stepInMountain, prev.stepsNeeded - 1);
      assert.equal(top.mountain, prev.mountain);
      assert.equal(top.next, s.mountain);
      assert.equal(s.summitsTotal, prev.summitsTotal + 1);
    } else {
      assert.equal(s.mountain, prev.mountain);
      assert.equal(s.stepInMountain, prev.stepInMountain + 1);
    }
    prev = s;
  }
});

test('歩数と山: おかしな値は 0 歩として扱う', () => {
  for (const v of [undefined, null, NaN, -3, 'abc', {}, Infinity]) assert.deepEqual(at(v), [1, '天保山', 0, 1], String(v));
  assert.deepEqual(at(2.9), [1, '茶臼山', 1, 2]);
  assert.deepEqual(at('3'), [1, '箕面山', 0, 2]);
  assert.equal(cleanSteps(-1), 0);
});

test('登頂の判定: 登頂した回だけ山を返す。エベレストだけ lapCompleted', () => {
  const between = (a, b) => summitBetween(journeyState(a), journeyState(b));
  assert.equal(between(0, 0), null);
  assert.equal(between(1, 2), null);
  assert.equal(between(8, 9), null);
  assert.equal(between(0, 1).mountain.name, '天保山');
  assert.equal(between(0, 1).next.name, '茶臼山');
  assert.equal(between(2, 3).mountain.name, '茶臼山');
  assert.equal(between(10, 11).mountain.name, '生駒山');
  const fuji = between(85, 86);
  assert.equal(fuji.mountain.name, '富士山');
  assert.equal(fuji.lapCompleted, false);
  assert.equal(fuji.next.name, '玉山');
  const everest = between(171, 172);
  assert.equal(everest.mountain.name, 'エベレスト');
  assert.equal(everest.lapCompleted, true);
  assert.equal(everest.next.name, '天保山');
  assert.equal(summitBetween(null, journeyState(1)), null);
});

test('節目: 通算 5, 10, 25, 50, 100, 200 回のときだけ', () => {
  assert.deepEqual([...MILESTONES], [5, 10, 25, 50, 100, 200]);
  const hits = [];
  for (let n = 0; n <= 250; n++) if (milestoneAt(n) != null) hits.push(milestoneAt(n));
  assert.deepEqual(hits, [5, 10, 25, 50, 100, 200]);
});

test('登頂の回数: 山ごとに累積する', () => {
  assert.deepEqual(summitCounts(0), MOUNTAINS.map(() => 0));
  assert.deepEqual(summitCounts(3).slice(0, 4), [1, 1, 0, 0]);
  assert.deepEqual(summitCounts(172), MOUNTAINS.map(() => 1));
  assert.deepEqual(summitCounts(175).slice(0, 4), [2, 2, 1, 1]);
});

test('日付: 端末の現地日付を YYYY-MM-DD に。一覧は重複なし・古い順', () => {
  assert.equal(localDateKey(new Date(2026, 11, 3, 23, 59)), '2026-12-03');
  assert.equal(localDateKey(new Date(2026, 0, 5, 0, 0)), '2026-01-05');
  assert.equal(localDateKey(new Date(NaN)), null);
  assert.deepEqual(cleanDays(['2026-12-03', '2026-12-01', '2026-12-03', 'x', 5, null, '2026-1-1']), ['2026-12-01', '2026-12-03']);
  assert.deepEqual(cleanDays('2026-12-03'), []);
});

// ---- 山の絵 ----
test('山の絵: すべての山に形があり、点は歩数ぶん、道はふもとから山頂へ登る', () => {
  assert.deepEqual([...SHAPE_IDS].sort(), MOUNTAINS.map((m) => m.id).sort());
  for (const m of MOUNTAINS) {
    const pts = trailPoints(m.id, m.steps);
    assert.equal(pts.length, m.steps + 1, m.name);
    for (let i = 1; i < pts.length; i++) assert.ok(pts[i][1] < pts[i - 1][1], `${m.name}: 一歩ごとに高くなる`);
    for (const [x, y] of pts) assert.ok(x > 0 && x < 320 && y > 0 && y <= 150, m.name);
    for (let step = 0; step <= m.steps; step++) {
      const svg = mountainSvg(m, { step, steps: m.steps });
      assert.equal((svg.match(/class="mt-dot /g) || []).length, m.steps, m.name);
      assert.equal((svg.match(/mt-dot is-done/g) || []).length, step, `${m.name} ${step}歩`);
      assert.ok(!svg.includes('NaN') && !svg.includes('undefined'), m.name);
      assert.equal(svg.includes('mt-flag is-up'), step === m.steps);
    }
    assert.ok(mountainSvg(m, { step: 1, steps: m.steps, advance: true }).includes('mt-move'));
    assert.ok(!mountainSvg(m, { mini: true }).includes('mt-dot'));
  }
});

// ---- 保存 ----
// tests/index.js から他のテストと一緒に読み込まれても保存先がまざらないよう、describe の中で差し替える
describe('山登りの保存', () => {
  beforeEach(() => {
    storage = fakeStorage();
    _setStorageForTest(storage);
  });

  test('保存: 最初は 0 歩・練習した日なし', () => {
    assert.deepEqual(getJourney(), { totalSteps: 0, days: [] });
  });

  test('保存: recordSession のたびに、結果に関係なく 1 歩進む（コース・やり方も問わない）', () => {
    const day = new Date(2026, 11, 3, 10, 0);
    const r1 = recordSession('words', 'pointing', results(10), day);
    assert.equal(r1.journey.before.totalSteps, 0);
    assert.equal(r1.journey.after.totalSteps, 1);
    assert.equal(summitBetween(r1.journey.before, r1.journey.after).mountain.name, '天保山');
    const r2 = recordSession('digits', 'paper', results(0), day); // 全問まちがい（レベルは下がる側）でも進む
    assert.equal(r2.change, 'stay'); // 下限なので下がらない
    assert.equal(r2.journey.after.totalSteps, 2);
    const r3 = recordSession('sentences', 'pointing', results(7), day); // 維持
    assert.equal(r3.journey.after.totalSteps, 3);
    assert.equal(summitBetween(r3.journey.before, r3.journey.after).mountain.name, '茶臼山');
    assert.deepEqual(getJourney(), { totalSteps: 3, days: ['2026-12-03'] });
    assert.deepEqual(saved(storage).journey, { totalSteps: 3, days: ['2026-12-03'] });
  });

  test('保存: レベルが下がった回も、維持の回と同じだけ進む', () => {
    recordSession('words', 'pointing', results(10));
    recordSession('words', 'pointing', results(10));
    const down = recordSession('words', 'pointing', results(2));
    assert.equal(down.change, 'down');
    const stay = recordSession('words', 'pointing', results(7));
    assert.equal(stay.change, 'stay');
    assert.equal(down.journey.after.totalSteps - down.journey.before.totalSteps, 1);
    assert.equal(stay.journey.after.totalSteps - stay.journey.before.totalSteps, 1);
    assert.equal(getJourney().totalSteps, 4);
  });

  test('保存: 同じ日は days が増えない。日が変わると増える', () => {
    recordSession('words', 'pointing', results(5), new Date(2026, 11, 3, 9, 0));
    recordSession('words', 'paper', results(5), new Date(2026, 11, 3, 21, 30));
    assert.deepEqual(getJourney().days, ['2026-12-03']);
    recordSession('digits', 'pointing', results(5), new Date(2026, 11, 4, 0, 5));
    recordSession('digits', 'pointing', results(5), new Date(2026, 11, 4, 8, 0));
    assert.deepEqual(getJourney(), { totalSteps: 4, days: ['2026-12-03', '2026-12-04'] });
  });

  test('保存: 1問もやっていない回は進まない（戻り値も今までどおり）', () => {
    const r = recordSession('words', 'pointing', []);
    assert.deepEqual(r, { correct: 0, total: 0, rate: 0, change: 'stay', oldLength: 2, newLength: 2, atMax: false });
    assert.deepEqual(getJourney(), { totalSteps: 0, days: [] });
  });

  test('保存: 戻り値の今までの項目は変わらない', () => {
    const r = recordSession('words', 'pointing', results(9));
    const { journey, ...rest } = r;
    assert.deepEqual(rest, { correct: 9, total: 10, rate: 0.9, change: 'up', oldLength: 2, newLength: 3, atMax: false });
    assert.deepEqual(Object.keys(journey), ['before', 'after']);
  });

  test('移行: journey の無い旧データは、全コースの履歴の件数と日付から作る。記録・設定・レベルは変わらない', () => {
    const iso = (y, mo, d, h) => new Date(y, mo - 1, d, h).toISOString();
    const old = {
      schemaVersion: 1,
      settings: { fontSize: 'xlarge', rate: 0.8, gapMs: 1500, sfxVolume: 0.3 },
      courses: {
        words: { length: 4, history: [
          { date: iso(2026, 11, 20, 10), mode: 'pointing', length: 4, correct: 7, total: 10 },
          { date: iso(2026, 11, 20, 9), mode: 'pointing', length: 3, correct: 9, total: 10 },
          { date: iso(2026, 11, 18, 15), mode: 'paper', length: 2, correct: 8, total: 10 },
        ] },
        digits: { length: 3, history: [
          { date: iso(2026, 11, 21, 23), mode: 'pointing', length: 2, correct: 10, total: 10 },
        ] },
        sentences: { length: 2, history: [
          { date: iso(2026, 11, 18, 8), mode: 'paper', length: 2, correct: 3, total: 10 },
          { date: 'こわれた日付', mode: 'paper', length: 2, correct: 3, total: 10 },
        ] },
      },
    };
    const text = JSON.stringify(old);
    storage = fakeStorage({ [STORAGE_KEY]: text });
    _setStorageForTest(storage);

    assert.deepEqual(getJourney(), { totalSteps: 6, days: ['2026-11-18', '2026-11-20', '2026-11-21'] });
    assert.equal(storage.getItem(STORAGE_KEY), text, '読んだだけでは保存データを書きかえない');
    assert.equal(getLength('words'), 4);
    assert.equal(getLength('digits'), 3);
    assert.equal(getLength('sentences'), 2);
    assert.deepEqual(getSettings(), old.settings);
    assert.deepEqual(getHistory('words'), old.courses.words.history);
    assert.deepEqual(getHistory('digits'), old.courses.digits.history);
    assert.equal(getHistory('sentences').length, 2);

    // 次の1回で、移行した歩数の続きから進む
    const r = recordSession('digits', 'pointing', results(10), new Date(2026, 11, 3, 10));
    assert.equal(r.journey.before.totalSteps, 6);
    assert.equal(r.journey.after.totalSteps, 7);
    assert.equal(r.journey.before.mountain.name, '二上山');
    const data = saved(storage);
    assert.deepEqual(data.journey, { totalSteps: 7, days: ['2026-11-18', '2026-11-20', '2026-11-21', '2026-12-03'] });
    assert.equal(data.schemaVersion, SCHEMA_VERSION);
    assert.deepEqual(data.settings, old.settings);
    assert.deepEqual(data.courses.words, old.courses.words, '他のコースの記録はそのまま');
    assert.equal(data.courses.words.length, 4);
    assert.equal(data.courses.digits.length, 4);
    assert.equal(data.courses.digits.history.length, 2);
    assert.deepEqual(data.courses.digits.history[1], old.courses.digits.history[0]);
    assert.equal(data.courses.sentences.history.length, 2);
  });

  test('移行: 一度 journey ができたら、履歴から数え直さない（履歴の上限を超えても歩数は減らない）', () => {
    storage = fakeStorage({ [STORAGE_KEY]: JSON.stringify({ schemaVersion: 1, journey: { totalSteps: 500, days: ['2025-01-01'] }, courses: {} }) });
    _setStorageForTest(storage);
    assert.deepEqual(getJourney(), { totalSteps: 500, days: ['2025-01-01'] });
    recordSession('words', 'pointing', results(10), new Date(2026, 11, 3));
    assert.deepEqual(getJourney(), { totalSteps: 501, days: ['2025-01-01', '2026-12-03'] });
  });

  test('保存: おかしな journey は整える。設定の保存では journey は変わらない', () => {
    storage = fakeStorage({ [STORAGE_KEY]: JSON.stringify({ journey: { totalSteps: -5, days: ['x', '2026-12-01', '2026-12-01'], memo: 'のこす' } }) });
    _setStorageForTest(storage);
    assert.deepEqual(getJourney(), { totalSteps: 0, days: ['2026-12-01'] });
    saveSettings({ rate: 0.8 });
    assert.deepEqual(saved(storage).journey, { totalSteps: 0, days: ['2026-12-01'], memo: 'のこす' });
  });

  test('resetAll: 山登りの記録も消える', () => {
    recordSession('words', 'pointing', results(10), new Date(2026, 11, 3));
    recordSession('digits', 'pointing', results(10), new Date(2026, 11, 3));
    assert.equal(getJourney().totalSteps, 2);
    resetAll();
    assert.equal(storage.getItem(STORAGE_KEY), null);
    assert.deepEqual(getJourney(), { totalSteps: 0, days: [] });
    for (const id of Object.keys(COURSES)) assert.deepEqual(getHistory(id), []);
    const r = recordSession('words', 'pointing', results(10), new Date(2026, 11, 4));
    assert.equal(r.journey.before.totalSteps, 0);
    assert.deepEqual(getJourney(), { totalSteps: 1, days: ['2026-12-04'] });
  });

  test('保存先が使えなくても、開いている間は進む', () => {
    _setStorageForTest(null);
    recordSession('words', 'pointing', results(10), new Date(2026, 11, 3));
    assert.deepEqual(getJourney(), { totalSteps: 1, days: ['2026-12-03'] });
  });
});
