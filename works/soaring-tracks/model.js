// 天翔ける轍の、描画に依らない数学。長さ 1 は画面の中の 100 m。
const { sin, cos, PI } = Math, TAU = 2 * PI;

// アクセルの目盛り 1 が秒速何 m か（目盛りの最高は 60）と、はしごの横木の間隔。
export const PACE = 5, RUNG = .15;

// 名前と、まっすぐ走って初めて出発点へ帰る道のり。帰る道のない宇宙は 0。
export const worlds = {
  branes: { name: '膜宇宙', lap: 0 },
  flat: { name: '星の平原', lap: 0 },
  sphere: { name: '球面', lap: TAU * 2.5 },
  torus: { name: 'トーラス', lap: TAU * (4.2 - 1.4) },
  hills: { name: '双曲山脈', lap: 0 },
  // 半径 5 の球で向かい合う点を同じ点とみなすので、大円の半分で帰る。
  rp: { name: '射影平面', lap: PI * 5 },
  // 輪を半周すると、管の上下が入れ替わった点と重なる。穴の縁の半径は 8.4 − 2.8。
  klein: { name: 'クラインの壺', lap: PI * (8.4 - 2.8) },
  shell: { name: '二重球面', lap: 0 },
  twin: { name: '二重トーラス', lap: 0 },
};
export const lap = key => worlds[key]?.lap ?? 0;

export function ball(u, v) { return [cos(u) * cos(v), sin(u) * cos(v), sin(v)]; }
export function ring(u, v, R, r) {
  const l = R + r * cos(v);
  return [l * cos(u), l * sin(u), r * sin(v)];
}

// ボーイ曲面の四次表示。球面上の p と −p は同じ位置に移る。
export function boy([x, y, z]) {
  const a = x * x, b = y * y, c = z * z, n = a + b + c, h = x + y + z;
  return [
    1.73 * ((b - c) * n + z * x * (c - a) + x * y * (b - a)),
    (2 * a - b - c) * n + 2 * y * z * (b - c) + z * x * (a - c) + x * y * (b - a),
    h * (h * h * h + 4 * (y - x) * (z - y) * (x - z)) * .25 - .83,
  ];
}

// 二重被覆の角度 u, v から、首が胴を突き抜けて戻る壺の形へ。bottle(u + π, −v) = bottle(u, v)。
export function bottle(u, v) {
  u = ((u % TAU) + TAU) % TAU;
  if (u >= PI) { u -= PI; v = -v; }
  const a = 2 * u, b = v + PI / 2, r = 4 * (1 - cos(a) / 2);
  const x = 6 * cos(a) * (1 + sin(a)) + r * (a < PI ? cos(a) * cos(b) : -cos(b));
  const y = 16 * sin(a) + (a < PI ? r * sin(a) * cos(b) : 0);
  return [(x - .6) * .165, r * sin(b) * .165, (y - 1) * .165];
}

// 二台は同じ点から等速で出発。距離と半径は m。角度は rad。
export const splitAngle = .105;
export function separationMeters(world, d) {
  const a = Math.sin(splitAngle / 2);
  if (world === 'flat') return 2 * a * d;
  if (world === 'sphere') return 500 * Math.asin(a * Math.abs(Math.sin(d / 250)));
  if (world !== 'hills') throw new RangeError(world);
  const t = d / 340;
  // t > 24 では asinh(a sinh t) = t + log(a) が倍精度の丸め誤差内。
  return 680 * (t > 24 ? t + Math.log(a) : Math.asinh(a * Math.sinh(t)));
}
