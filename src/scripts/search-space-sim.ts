// Toy 2-D parameter space for the MERGEvolve project page.
// In practice d ≫ M, so M experts span only a thin (M−1)-dim affine subspace; in 2-D that subspace is a line.

export type Vec = [number, number];

export const WORLD = { x0: -1.7, x1: 1.7, y0: -1.0, y1: 1.0 };

const P0: Vec = [-0.15, -0.32];
const DIR: Vec = (() => {
  const n = Math.hypot(1, 0.3);
  return [1 / n, 0.3 / n];
})();

export const onLine = (t: number): Vec => [P0[0] + DIR[0] * t, P0[1] + DIR[1] * t];

export const EXPERT_T = [-1.05, -0.78, -0.5, -0.28, -0.05, 0.18, 0.4];
export const EXPERTS: Vec[] = EXPERT_T.map(onLine);
export const T_MIN = Math.min(...EXPERT_T);
export const T_MAX = Math.max(...EXPERT_T);
export const STAR: Vec = [0.78, 0.42];

const BUMPS = [
  { c: STAR, a: 1, s: 0.62 },
  { c: [-1.0, 0.5] as Vec, a: 0.3, s: 0.24 },
  { c: [0.45, -0.8] as Vec, a: 0.2, s: 0.2 },
];

export function fitness([x, y]: Vec): number {
  let v = 0;
  for (const b of BUMPS) v += b.a * Math.exp(-((x - b.c[0]) ** 2 + (y - b.c[1]) ** 2) / (2 * b.s ** 2));
  return v;
}

export const F_STAR = fitness(STAR);
export const score = (p: Vec) => fitness(p) / F_STAR;

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function gaussian(rand: () => number) {
  let u = 0;
  let v = 0;
  while (!u) u = rand();
  while (!v) v = rand();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

/** Rank-based utilities (Eq. 11): index 0 is the best-ranked candidate; they sum to zero. */
export function utilities(n: number): number[] {
  const base = Math.log(n / 2 + 1);
  const raw = Array.from({ length: n }, (_, j) => Math.max(0, base - Math.log(j + 1)));
  const sum = raw.reduce((a, b) => a + b, 0);
  return raw.map((r) => r / sum - 1 / n);
}

/** Static merging: the best any convex combination of the experts can do. */
export function simulateStatic() {
  const steps = 48;
  const start = EXPERT_T.reduce((a, b) => a + b, 0) / EXPERT_T.length;
  let best = { t: start, v: -Infinity };
  for (let i = 0; i <= 400; i++) {
    const t = T_MIN + ((T_MAX - T_MIN) * i) / 400;
    const v = fitness(onLine(t));
    if (v > best.v) best = { t, v };
  }
  const path = Array.from({ length: steps + 1 }, (_, i) => {
    const k = i / steps;
    const e = 1 - (1 - k) ** 3;
    return onLine(start + (best.t - start) * e);
  });
  return { path, final: onLine(best.t) };
}

/** Model Swarms: PSO whose particles are affine combinations of the experts (they stay on the line). */
export function simulateSwarms(seed = 11) {
  const rand = mulberry32(seed);
  const N = 8;
  const T = 16;
  const [wv, wp, wg, ww] = [0.45, 0.5, 0.8, 0.25];
  const step = 0.9;

  const pos = Array.from({ length: N }, () => {
    const a = EXPERT_T[Math.floor(rand() * EXPERT_T.length)]!;
    const b = EXPERT_T[Math.floor(rand() * EXPERT_T.length)]!;
    const w = rand();
    return w * a + (1 - w) * b;
  });
  const vel = pos.map(() => 0);
  const f = (t: number) => fitness(onLine(t));
  const pbest = [...pos];
  let gbest = pos.reduce((b, t) => (f(t) > f(b) ? t : b), pos[0]!);
  let gworst = pos.reduce((w, t) => (f(t) < f(w) ? t : w), pos[0]!);

  const frames: number[][] = [[...pos]];
  for (let it = 0; it < T; it++) {
    for (let i = 0; i < N; i++) {
      const t = pos[i]!;
      vel[i] =
        wv * vel[i]! +
        wp * rand() * (pbest[i]! - t) +
        wg * rand() * (gbest - t) -
        ww * rand() * (gworst - t);
      pos[i] = t + step * vel[i]!;
      if (f(pos[i]!) > f(pbest[i]!)) pbest[i] = pos[i]!;
      if (f(pos[i]!) > f(gbest)) gbest = pos[i]!;
      if (f(pos[i]!) < f(gworst)) gworst = pos[i]!;
    }
    frames.push([...pos]);
  }
  return { frames: frames.map((ts) => ts.map(onLine)), best: onLine(gbest) };
}

/** MERGEvolve: utility-weighted merge (Eq. 1) followed by ES with Gaussian perturbations (Eq. 2). */
export function simulateMergevolve(seed = 7) {
  const rand = mulberry32(seed);
  const ranked = EXPERTS.map((p, i) => ({ p, i, v: fitness(p) })).sort((a, b) => b.v - a.v);
  const u = utilities(ranked.length).map((w) => Math.max(0, w + 1 / ranked.length));
  const uSum = u.reduce((a, b) => a + b, 0);
  const mergeWeights = new Array<number>(EXPERTS.length).fill(0);
  ranked.forEach((r, k) => (mergeWeights[r.i] = u[k]! / uSum));
  let theta: Vec = [0, 0];
  EXPERTS.forEach((p, i) => {
    theta = [theta[0] + mergeWeights[i]! * p[0], theta[1] + mergeWeights[i]! * p[1]];
  });
  const init = theta;

  const N = 10;
  const T = 14;
  const sigma = 0.12;
  const alpha = 0.15;
  const util = utilities(N);
  const iterations: { theta: Vec; samples: { p: Vec; rank: number }[]; next: Vec }[] = [];

  for (let t = 0; t < T; t++) {
    const eps = Array.from({ length: N }, () => [gaussian(rand), gaussian(rand)] as Vec);
    const scored = eps
      .map((e) => ({ e, p: [theta[0] + sigma * e[0], theta[1] + sigma * e[1]] as Vec }))
      .map((s) => ({ ...s, v: fitness(s.p) }))
      .sort((a, b) => b.v - a.v);
    let g: Vec = [0, 0];
    scored.forEach((s, k) => {
      g = [g[0] + util[k]! * s.e[0], g[1] + util[k]! * s.e[1]];
    });
    const next: Vec = [theta[0] + (alpha / (N * sigma)) * g[0], theta[1] + (alpha / (N * sigma)) * g[1]];
    iterations.push({ theta, samples: scored.map((s, rank) => ({ p: s.p, rank })), next });
    theta = next;
  }
  return { mergeWeights, init, iterations, final: theta };
}
