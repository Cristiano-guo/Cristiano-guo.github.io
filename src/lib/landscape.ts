/** Build-time generator for the layered West Lake hills in the hero. */

export const SCENE_W = 1440;
export const SCENE_H = 560;
export const HORIZON = 360;

function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface RidgeOptions {
  seed: number;
  base: number;
  amp: number;
  freqs: number[];
  /** Lower the middle so the lake stays open (0 = none, 1 = full). */
  openCenter?: number;
  sharpness?: number;
}

export interface Ridge {
  d: string;
  y: (x: number) => number;
}

export function ridge({ seed, base, amp, freqs, openCenter = 0, sharpness = 1.25 }: RidgeOptions): Ridge {
  const rand = mulberry32(seed);
  const comps = freqs.map((f, i) => ({ f, p: rand() * Math.PI * 2, a: (rand() * 0.5 + 0.5) / (i + 1) }));
  const total = comps.reduce((s, c) => s + c.a, 0);

  const y = (x: number) => {
    const u = x / SCENE_W;
    let v = comps.reduce((s, c) => s + c.a * (0.5 + 0.5 * Math.sin(u * c.f * Math.PI * 2 + c.p)), 0) / total;
    v = Math.pow(v, sharpness);
    // Height above the horizon: `base` is the lowest ridge line, `amp` adds peaks on top.
    let h = HORIZON - base + amp * v;
    if (openCenter) {
      const edge = Math.min(1, Math.pow(Math.abs(u - 0.5) * 2, 1.6) * 1.15);
      h *= 1 - openCenter + openCenter * edge;
    }
    return HORIZON - h;
  };

  const step = 8;
  let d = `M0 ${HORIZON}`;
  for (let x = 0; x <= SCENE_W; x += step) d += ` L${x} ${y(x).toFixed(1)}`;
  d += ` L${SCENE_W} ${HORIZON} Z`;
  return { d, y };
}

/** Find the highest point (smallest y) of a ridge within [from, to] (fractions of width). */
export function peak(r: Ridge, from: number, to: number) {
  let best = { x: from * SCENE_W, y: Infinity };
  for (let x = from * SCENE_W; x <= to * SCENE_W; x += 2) {
    const y = r.y(x);
    if (y < best.y) best = { x, y };
  }
  return best;
}

/** Leifeng-style pagoda silhouette in a 40 x 100 box, base at y = 100. */
export function pagodaPath(): string {
  const cx = 20;
  const parts: string[] = [];
  let yb = 100;
  const tiers = 5;
  // Plinth
  parts.push(rect(cx - 13, yb - 4, 26, 4));
  yb -= 4;
  for (let i = 0; i < tiers; i++) {
    const bodyW = 18 - i * 2.4;
    const bodyH = 11 - i * 0.9;
    parts.push(rect(cx - bodyW / 2, yb - bodyH, bodyW, bodyH));
    yb -= bodyH;
    // Upturned eave
    const eaveW = bodyW + 11 - i * 0.6;
    const l = cx - eaveW / 2;
    const r = cx + eaveW / 2;
    parts.push(
      `M${l - 1.2} ${yb - 2.6} Q${l + 2} ${yb - 0.6} ${l + 4} ${yb - 2.6} L${r - 4} ${yb - 2.6} Q${r - 2} ${yb - 0.6} ${r + 1.2} ${yb - 2.6} L${cx + bodyW / 2 - 1} ${yb + 1.2} L${cx - bodyW / 2 + 1} ${yb + 1.2} Z`,
    );
    yb -= 2.6;
  }
  // Roof and finial
  parts.push(`M${cx - 6} ${yb} L${cx} ${yb - 7} L${cx + 6} ${yb} Z`);
  parts.push(rect(cx - 0.6, yb - 14, 1.2, 8));
  return parts.join(" ");
}

function rect(x: number, y: number, w: number, h: number) {
  return `M${x} ${y} h${w} v${h} h${-w} Z`;
}

/** Deterministic star field for the night sky. */
export function stars(count: number, seed = 42) {
  const rand = mulberry32(seed);
  return Array.from({ length: count }, () => ({
    x: rand() * 100,
    y: rand() * 62,
    r: rand() * 0.9 + 0.3,
    o: rand() * 0.6 + 0.25,
    twinkle: rand() < 0.3,
    delay: rand() * 6,
  }));
}
