// ききとりチャレンジ 山の絵（SVG をコードで作る）  作成：KENTA SHINKAWA
//
// 白地に濃紺の線＋橙のアクセントの線画。山ごとに少しずつ形を変えています。
// mountainSvg() は SVG の文字列を返すだけ（画面にはさわらない）。色と動きは css/style.css の .mt-* が担当。

const W = 320;
const TOP = -22;   // 旗と登山者のぶん、上に余白をとる
const BASE = 150;  // 地面の高さ
const BOTTOM = 157;

// 山の形: pts は左のふもと→右のふもとの折れ線、peak は山頂の点の番号。
// smooth: なだらかな曲線で描く／snow: この高さより上に雪／extra: 山ごとの小さな目印
const SHAPES = {
  tempozan: { pts: [[92, 150], [126, 136], [160, 128], [194, 136], [228, 150]], peak: 2, smooth: true, extra: 'waves' },
  chausuyama: { pts: [[66, 150], [108, 126], [148, 108], [176, 102], [208, 114], [254, 150]], peak: 3, smooth: true },
  minoo: { pts: [[30, 150], [80, 122], [125, 100], [165, 88], [205, 100], [245, 124], [290, 150]], peak: 3, smooth: true },
  nijo: { pts: [[22, 150], [72, 114], [112, 78], [150, 106], [196, 58], [242, 104], [298, 150]], peak: 4, smooth: true },
  ikoma: { pts: [[14, 150], [66, 120], [118, 94], [164, 68], [204, 84], [254, 114], [306, 150]], peak: 3, smooth: true, extra: 'towers' },
  myoken: { pts: [[24, 150], [72, 118], [118, 98], [162, 62], [200, 82], [240, 94], [296, 150]], peak: 3, smooth: true },
  hiei: { pts: [[18, 150], [68, 112], [104, 84], [130, 94], [176, 54], [216, 90], [262, 120], [302, 150]], peak: 4 },
  iwawaki: { pts: [[18, 150], [68, 110], [114, 68], [148, 58], [170, 58], [192, 58], [226, 76], [262, 114], [302, 150]], peak: 4, smooth: true },
  rokko: { pts: [[8, 150], [48, 106], [94, 80], [140, 70], [186, 54], [228, 72], [272, 102], [312, 150]], peak: 4 },
  katsuragi: { pts: [[10, 150], [54, 104], [100, 62], [136, 52], [170, 48], [206, 52], [240, 72], [276, 110], [310, 150]], peak: 4, smooth: true },
  kongo: { pts: [[22, 150], [78, 102], [124, 64], [150, 46], [180, 66], [214, 60], [256, 102], [298, 150]], peak: 3 },
  ibuki: { pts: [[18, 150], [58, 120], [98, 72], [138, 48], [168, 42], [196, 52], [218, 66], [262, 112], [302, 150]], peak: 4 },
  daisen: { pts: [[26, 150], [88, 102], [128, 60], [150, 40], [164, 50], [180, 44], [202, 62], [242, 106], [294, 150]], peak: 3 },
  ishizuchi: { pts: [[28, 150], [84, 114], [120, 98], [150, 54], [166, 36], [178, 60], [202, 72], [238, 114], [292, 150]], peak: 4 },
  hakusan: { pts: [[12, 150], [58, 106], [98, 68], [124, 54], [146, 62], [170, 38], [196, 58], [216, 52], [256, 98], [308, 150]], peak: 5, snow: 58 },
  tateyama: { pts: [[12, 150], [54, 110], [84, 78], [104, 58], [120, 70], [140, 46], [160, 34], [178, 52], [196, 44], [222, 74], [264, 112], [308, 150]], peak: 6, snow: 62 },
  fuji: { pts: [[12, 150], [62, 124], [106, 86], [140, 38], [160, 38], [180, 38], [214, 86], [258, 124], [308, 150]], peak: 4, snow: 62 },
  yushan: { pts: [[18, 150], [68, 114], [108, 88], [140, 52], [160, 32], [182, 58], [216, 76], [256, 112], [302, 150]], peak: 4 },
  kinabalu: { pts: [[12, 150], [58, 110], [94, 68], [112, 46], [124, 56], [136, 40], [150, 52], [164, 32], [176, 50], [190, 42], [206, 64], [252, 110], [308, 150]], peak: 7 },
  matterhorn: { pts: [[38, 150], [98, 120], [134, 94], [156, 54], [172, 24], [177, 50], [190, 70], [202, 98], [242, 124], [288, 150]], peak: 4, snow: 66 },
  montblanc: { pts: [[8, 150], [52, 114], [88, 86], [120, 70], [150, 44], [176, 32], [202, 44], [230, 70], [264, 102], [312, 150]], peak: 5, smooth: true, snow: 84 },
  kilimanjaro: { pts: [[4, 150], [58, 112], [104, 66], [130, 52], [160, 48], [194, 52], [218, 66], [264, 112], [316, 150]], peak: 4, snow: 64 },
  denali: { pts: [[8, 150], [48, 112], [84, 82], [110, 50], [128, 58], [150, 40], [170, 28], [190, 52], [216, 66], [256, 106], [312, 150]], peak: 6, snow: 96 },
  aconcagua: { pts: [[12, 150], [54, 118], [94, 98], [124, 58], [150, 38], [186, 28], [200, 46], [212, 86], [250, 114], [308, 150]], peak: 5, snow: 60 },
  k2: { pts: [[36, 150], [84, 120], [116, 92], [128, 96], [144, 56], [160, 22], [178, 58], [194, 64], [210, 96], [240, 122], [286, 150]], peak: 5, snow: 86 },
  everest: { pts: [[4, 150], [40, 114], [70, 94], [92, 62], [108, 72], [130, 48], [158, 22], [176, 46], [196, 54], [214, 42], [232, 64], [268, 106], [316, 150]], peak: 6, snow: 90 },
};
const FALLBACK = SHAPES.myoken;

const r1 = (n) => Math.round(n * 10) / 10;
const pt = (p) => `${r1(p[0])},${r1(p[1])}`;
const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];

let uid = 0;

// 山の輪郭（左のふもと→右のふもと）
function outlinePath(shape) {
  const p = shape.pts;
  if (!shape.smooth) return `M${p.map(pt).join(' L')}`;
  let d = `M${pt(p[0])} L${pt(mid(p[0], p[1]))}`;
  for (let i = 1; i < p.length - 1; i++) d += ` Q${pt(p[i])} ${pt(mid(p[i], p[i + 1]))}`;
  return `${d} L${pt(p[p.length - 1])}`;
}

// 山頂の位置（なだらかに描く山は、曲線が角の少し下を通る）
function peakPoint(shape) {
  const p = shape.pts;
  const k = shape.peak;
  if (!shape.smooth) return p[k];
  return [0.75 * p[k][0] + 0.125 * (p[k - 1][0] + p[k + 1][0]), 0.75 * p[k][1] + 0.125 * (p[k - 1][1] + p[k + 1][1])];
}

// 山頂から左右へ下りていき、高さ y で山の端にあたる x を求める
function edgesAt(shape, y) {
  const p = shape.pts;
  const cross = (a, b) => (b[1] === a[1] ? b[0] : a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
  let left = p[0][0];
  for (let i = shape.peak; i > 0; i--) {
    if (p[i - 1][1] >= y && p[i][1] <= y) { left = cross(p[i], p[i - 1]); break; }
  }
  let right = p[p.length - 1][0];
  for (let i = shape.peak; i < p.length - 1; i++) {
    if (p[i + 1][1] >= y && p[i][1] <= y) { right = cross(p[i], p[i + 1]); break; }
  }
  return [left, right];
}

// x の位置での山肌の高さ
function surfaceY(shape, x) {
  const p = shape.pts;
  for (let i = 0; i < p.length - 1; i++) {
    if (x >= p[i][0] && x <= p[i + 1][0]) {
      const t = (x - p[i][0]) / (p[i + 1][0] - p[i][0] || 1);
      return p[i][1] + t * (p[i + 1][1] - p[i][1]);
    }
  }
  return BASE;
}

/**
 * 登山道の点（ふもと＝0番、山頂＝steps番）。ジグザグに登る。
 * @returns {number[][]} steps+1 個の [x, y]
 */
export function trailPoints(mountainId, steps) {
  const shape = SHAPES[mountainId] || FALLBACK;
  const n = Math.max(1, Math.floor(steps) || 1);
  const peak = peakPoint(shape);
  const list = [];
  for (let i = 0; i < n; i++) {
    const y = BASE - (i / n) * (BASE - peak[1]);
    const [left, right] = edgesAt(shape, y);
    const side = (n - i) % 2 === 1 ? -1 : 1; // 最後の折り返しが左から山頂へ向かうようにそろえる
    list.push([r1((left + right) / 2 + side * ((right - left) / 2) * 0.46), r1(y)]);
  }
  list.push([r1(peak[0]), r1(peak[1])]);
  return list;
}

function snowCap(shape, clipId) {
  if (shape.snow == null) return '';
  const y = shape.snow;
  let d = `M0,${TOP} L0,${y}`;
  for (let x = 0, i = 0; x < W; x += 11, i++) d += ` L${x + 5.5},${y + (i % 2 === 0 ? 7 : -3)} L${x + 11},${y}`;
  d += ` L${W},${TOP} Z`;
  return `<path class="mt-snow" clip-path="url(#${clipId})" d="${d}"/>`;
}

function extras(shape, peak) {
  if (shape.extra === 'waves') {
    // 天保山は海のそば
    const wave = (x, y) => `<path class="mt-deco" d="M${x},${y} q5,-5 10,0 t10,0 t10,0"/>`;
    return wave(246, 142) + wave(262, 133) + wave(38, 142);
  }
  if (shape.extra === 'towers') {
    // 生駒山の山上の電波塔
    return [-20, 16, 28].map((dx, i) => {
      const x = r1(peak[0] + dx);
      const y = r1(surfaceY(shape, x) + 1);
      const top = y - (i === 1 ? 17 : 12);
      return `<path class="mt-deco" d="M${x - 3},${y} L${x},${top} L${x + 3},${y}"/>`;
    }).join('');
  }
  return '';
}

// 登山者（足もとが原点）
function climber(k) {
  const s = r1(1.3 * k);
  const body = 'M0,-12 V-6 M0,-6 L-3.6,0 M0,-6 L3.6,0 M0,-10.5 L4.8,-7.5 M6.4,-12.5 V0';
  return `<g transform="scale(${s})">`
    + `<path class="mt-climber-halo" d="${body}"/><circle class="mt-climber-halo" cx="0" cy="-15.6" r="3.2"/>`
    + `<path class="mt-climber-line" d="${body}"/><circle class="mt-climber-head" cx="0" cy="-15.6" r="3.2"/></g>`;
}

/**
 * 山の絵を作る。
 * @param {{id:string}} mountain journey.js の山
 * @param {object} [opt]
 * @param {number} [opt.step]       いまいる位置（0＝ふもと 〜 steps＝山頂）
 * @param {number} [opt.steps]      山頂までの歩数
 * @param {boolean} [opt.advance]   ひとつ前の点から step まで歩く動きをつける
 * @param {boolean} [opt.mini]      一覧用の小さな絵（山の形と旗だけ）
 * @param {boolean} [opt.flag]      mini のとき、登頂の旗を立てる
 * @param {number} [opt.scale]      点・登山者・線の太さの倍率（小さく表示するときに大きくする）
 * @returns {string} SVG の文字列
 */
export function mountainSvg(mountain, opt = {}) {
  const id = mountain && mountain.id;
  const shape = SHAPES[id] || FALLBACK;
  const mini = !!opt.mini;
  const k = Number(opt.scale) > 0 ? Number(opt.scale) : 1;
  const steps = Math.max(1, Math.floor(opt.steps) || (mountain && mountain.steps) || 1);
  const step = Math.min(steps, Math.max(0, Math.floor(opt.step) || 0));
  const advance = !!opt.advance && step > 0 && !mini;
  const summited = mini ? !!opt.flag : step >= steps;
  const peak = peakPoint(shape).map(r1);
  const outline = outlinePath(shape);
  const clipId = `mt-clip-${++uid}`;
  const sw = (n) => r1(n * k);

  // 低い山は上の余白を切りつめる（一覧用の小さな絵は、高さをくらべられるように全部同じ枠）
  const top = mini ? TOP : Math.max(TOP - 4 * (k - 1), Math.floor(peak[1] - 46 * k));

  let out = `<svg class="mt${mini ? ' mt--mini' : ''}" viewBox="0 ${top} ${W} ${BOTTOM - top}" aria-hidden="true" focusable="false">`;
  if (shape.snow != null) out += `<clipPath id="${clipId}"><path d="${outline} Z"/></clipPath>`;
  out += `<path class="mt-body" d="${outline} Z"/>`;
  out += snowCap(shape, clipId);
  out += `<path class="mt-outline" stroke-width="${sw(2.6)}" d="${outline}"/>`;
  out += `<path class="mt-ground" stroke-width="${sw(2.6)}" d="M4,${BASE} H${W - 4}"/>`;
  out += extras(shape, peak);

  const flagTop = summited && !mini ? 38 * k : 24 * k; // 登頂したら、登山者の頭の上で旗がひるがえる
  const fw = 15 * k;
  const fh = 11 * k;
  const flag = (cls) => `<g class="mt-flag ${cls}">`
    + `<path class="mt-flag-pole" stroke-width="${sw(2)}" d="M${peak[0]},${peak[1]} v${r1(-flagTop)}"/>`
    + `<path class="mt-flag-cloth" stroke-width="${sw(1.6)}" d="M${peak[0]},${r1(peak[1] - flagTop)} l${r1(fw)},${r1(fh / 2)} l${r1(-fw)},${r1(fh / 2)} Z"/></g>`;

  if (mini) {
    if (summited) out += flag('is-up');
    return `${out}</svg>`;
  }

  const pts = trailPoints(id, steps);
  const line = (list) => list.map(pt).join(' ');
  out += `<polyline class="mt-trail" stroke-width="${sw(2.2)}" stroke-dasharray="${sw(3)} ${sw(4.5)}" points="${line(pts)}"/>`;
  const walked = advance ? step - 1 : step;
  if (walked > 0) out += `<polyline class="mt-walked" stroke-width="${sw(3.2)}" points="${line(pts.slice(0, walked + 1))}"/>`;
  if (advance) out += `<path class="mt-walked mt-new-seg" pathLength="1" stroke-width="${sw(3.2)}" d="M${pt(pts[step - 1])} L${pt(pts[step])}"/>`;

  out += `<circle class="mt-start" cx="${pts[0][0]}" cy="${pts[0][1]}" r="${sw(3)}"/>`;
  for (let i = 1; i <= steps; i++) {
    const cls = i < step || (i === step && !advance) ? 'is-done' : i === step ? 'is-done mt-new-dot' : 'is-todo';
    out += `<circle class="mt-dot ${cls}" stroke-width="${sw(1.8)}" cx="${pts[i][0]}" cy="${pts[i][1]}" r="${sw(4.3)}"/>`;
  }
  out += flag(summited ? (advance ? 'is-up mt-new-flag' : 'is-up') : 'is-waiting');

  const here = pts[step];
  const from = advance ? pts[step - 1] : here;
  out += `<g transform="translate(${here[0]},${here[1]})">`
    + `<g class="mt-climber${advance ? ' mt-move' : ''}" style="--dx:${r1(from[0] - here[0])}px;--dy:${r1(from[1] - here[1])}px">`
    + `<circle class="mt-here" r="${sw(5.2)}"/>${climber(k)}</g></g>`;
  return `${out}</svg>`;
}

/** テスト用: 絵を用意してある山の id 一覧。 */
export const SHAPE_IDS = Object.freeze(Object.keys(SHAPES));
