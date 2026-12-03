// ききとりチャレンジ 山登り（練習の道のり）  作成：KENTA SHINKAWA
//
// 1回（10問）を最後まで終えるごとに、正解数・コース・やり方に関係なく「1歩」進みます。
// 3コース共通で1本の道。低い山から順に登り、富士山（日本の山）のあとは世界の山へ。
// エベレストに登頂したら2周目として天保山から再開します。
// ここにはデータと計算だけを置きます（画面の部品は置かない。node でテストできる純粋関数）。

const m = (id, name, kana, height, area, steps, region = 'japan') => Object.freeze({ id, name, kana, height, area, steps, region });
const w = (id, name, kana, height, area, steps) => m(id, name, kana, height, area, steps, 'world');

/** 山の一覧（低い順）。steps は登頂までに必要な歩数（＝練習の回数）。region は 'japan'（日本の山）か 'world'（世界の山）。 */
export const MOUNTAINS = Object.freeze([
  m('tempozan', '天保山', 'てんぽうざん', 4.5, '大阪', 1),
  m('chausuyama', '茶臼山', 'ちゃうすやま', 26, '大阪', 2),
  m('minoo', '箕面山', 'みのおやま', 355, '大阪', 2),
  m('nijo', '二上山', 'にじょうざん', 517, '大阪・奈良', 3),
  m('ikoma', '生駒山', 'いこまやま', 642, '大阪・奈良', 3),
  m('myoken', '妙見山', 'みょうけんさん', 660, '大阪・兵庫', 3),
  m('hiei', '比叡山', 'ひえいざん', 848, '京都・滋賀', 4),
  m('iwawaki', '岩湧山', 'いわわきさん', 897, '大阪', 4),
  m('rokko', '六甲山', 'ろっこうさん', 931, '兵庫', 4),
  m('katsuragi', '大和葛城山', 'やまとかつらぎさん', 959, '大阪・奈良', 5),
  m('kongo', '金剛山', 'こんごうさん', 1125, '大阪・奈良', 5),
  m('ibuki', '伊吹山', 'いぶきやま', 1377, '滋賀', 6),
  m('daisen', '大山', 'だいせん', 1729, '鳥取', 7),
  m('ishizuchi', '石鎚山', 'いしづちさん', 1982, '愛媛', 8),
  m('hakusan', '白山', 'はくさん', 2702, '石川・岐阜', 9),
  m('tateyama', '立山', 'たてやま', 3015, '富山', 10),
  m('fuji', '富士山', 'ふじさん', 3776, '静岡・山梨', 10),
  w('yushan', '玉山', 'ぎょくさん', 3952, '台湾', 8),
  w('kinabalu', 'キナバル山', '', 4095, 'マレーシア', 8),
  w('matterhorn', 'マッターホルン', '', 4478, 'スイス・イタリア', 8),
  w('montblanc', 'モンブラン', '', 4806, 'フランス・イタリア', 8),
  w('kilimanjaro', 'キリマンジャロ', '', 5895, 'タンザニア', 10),
  w('denali', 'デナリ', '', 6190, 'アメリカ', 10),
  w('aconcagua', 'アコンカグア', '', 6961, 'アルゼンチン', 10),
  w('k2', 'K2', 'ケーツー', 8611, 'パキスタン・中国', 12),
  w('everest', 'エベレスト', '', 8849, 'ネパール・中国', 12),
]);

/** 1周（天保山〜エベレスト）に必要な歩数。 */
export const STEPS_PER_LAP = MOUNTAINS.reduce((sum, x) => sum + x.steps, 0);

/** 節目として一言そえる通算回数。 */
export const MILESTONES = Object.freeze([5, 10, 25, 50, 100, 200]);

/** 歩数を 0 以上の整数に整える。 */
export function cleanSteps(value) {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
}

/**
 * 通算の歩数から、いまどの山のどこにいるかを求める。
 * 登頂した瞬間に次の山のふもと（stepInMountain: 0）へ移る。
 * @returns {{ totalSteps:number, lap:number, mountainIndex:number, mountain:object,
 *            stepInMountain:number, stepsNeeded:number, stepsLeft:number, summitsTotal:number }}
 *   lap は 1 から。summitsTotal はこれまでに登頂した山の数（周回をまたいで累積）。
 */
export function journeyState(totalSteps) {
  const total = cleanSteps(totalSteps);
  const lap = Math.floor(total / STEPS_PER_LAP) + 1;
  let rest = total % STEPS_PER_LAP;
  let mountainIndex = 0;
  while (rest >= MOUNTAINS[mountainIndex].steps) {
    rest -= MOUNTAINS[mountainIndex].steps;
    mountainIndex++;
  }
  const mountain = MOUNTAINS[mountainIndex];
  return {
    totalSteps: total,
    lap,
    mountainIndex,
    mountain,
    stepInMountain: rest,
    stepsNeeded: mountain.steps,
    stepsLeft: mountain.steps - rest,
    summitsTotal: (lap - 1) * MOUNTAINS.length + mountainIndex,
  };
}

/**
 * 1歩進む前と後をくらべて、その回に登頂した山を返す（登頂していなければ null）。
 * @returns {null | { mountain:object, mountainIndex:number, lapCompleted:boolean, next:object }}
 */
export function summitBetween(before, after) {
  if (!before || !after || after.summitsTotal <= before.summitsTotal) return null;
  return {
    mountain: before.mountain,
    mountainIndex: before.mountainIndex,
    lapCompleted: after.lap > before.lap, // エベレストに登頂して、次の周へ進んだ
    next: after.mountain,
  };
}

/** その通算回数が節目なら数を、ちがえば null を返す。 */
export function milestoneAt(totalSteps) {
  const n = cleanSteps(totalSteps);
  return MILESTONES.includes(n) ? n : null;
}

/** それぞれの山に、これまで何回登頂したか（山の順の配列）。 */
export function summitCounts(totalSteps) {
  const s = journeyState(totalSteps);
  return MOUNTAINS.map((_, i) => s.lap - 1 + (i < s.mountainIndex ? 1 : 0));
}

/** 標高の表示（例: 4.5m、3776m）。 */
export function heightText(mountain) {
  return `${mountain.height}m`;
}

/** 端末の現地日付を 'YYYY-MM-DD' にする。日付として読めなければ null。 */
export function localDateKey(date) {
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return null;
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

/** 練習した日の一覧を整える（形のおかしいもの・重複をのぞき、古い順に並べる）。 */
export function cleanDays(days) {
  if (!Array.isArray(days)) return [];
  return [...new Set(days.filter((d) => typeof d === 'string' && DAY_RE.test(d)))].sort();
}
