import {
  EXPERTS,
  STAR,
  T_MAX,
  T_MIN,
  WORLD,
  fitness,
  onLine,
  score,
  simulateMergevolve,
  simulateStatic,
  simulateSwarms,
  type Vec,
} from "./search-space-sim";

type Mode = "static" | "swarms" | "mergevolve";
const MODES: Mode[] = ["static", "swarms", "mergevolve"];
const LEVELS = [0.12, 0.22, 0.32, 0.42, 0.52, 0.62, 0.72, 0.82, 0.92];

const SIM = {
  static: simulateStatic(),
  swarms: simulateSwarms(5),
  mergevolve: simulateMergevolve(7),
};
const RESULT: Record<Mode, Vec> = {
  static: SIM.static.final,
  swarms: SIM.swarms.best,
  mergevolve: SIM.mergevolve.final,
};

const DURATION: Record<Mode, number> = {
  static: 1800,
  swarms: SIM.swarms.frames.length * 260,
  mergevolve: 1400 + SIM.mergevolve.iterations.length * 420,
};

const COLORS = {
  expert: "#34a86b",
  swarms: "#4f7cff",
  star: "#f5a623",
};

interface Palette {
  bg: string;
  text: string;
  text2: string;
  text3: string;
  line: string;
  accent: string;
  accent2: string;
  heat: [number, number, number];
  dark: boolean;
}

function readPalette(): Palette {
  const cs = getComputedStyle(document.documentElement);
  const v = (name: string) => cs.getPropertyValue(name).trim();
  const dark = document.documentElement.dataset.theme === "dark";
  const heat = (v("--strand-a") || "42, 121, 128").split(",").map((n) => Number(n.trim())) as [number, number, number];
  return {
    bg: v("--bg-elev") || "#fff",
    text: v("--text"),
    text2: v("--text-2"),
    text3: v("--text-3"),
    line: v("--line-strong"),
    accent: v("--accent"),
    accent2: v("--accent-2"),
    heat,
    dark,
  };
}

/** Marching squares: iso-line segments of `fitness` in world coordinates. */
function contours(cols = 136, rows = 80) {
  const dx = (WORLD.x1 - WORLD.x0) / cols;
  const dy = (WORLD.y1 - WORLD.y0) / rows;
  const grid: number[][] = [];
  for (let j = 0; j <= rows; j++) {
    const row: number[] = [];
    for (let i = 0; i <= cols; i++) row.push(fitness([WORLD.x0 + i * dx, WORLD.y0 + j * dy]));
    grid.push(row);
  }
  return LEVELS.map((level) => {
    const segs: [Vec, Vec][] = [];
    const lerp = (a: number, b: number) => (level - a) / (b - a);
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const a = grid[j]![i]!;
        const b = grid[j]![i + 1]!;
        const c = grid[j + 1]![i + 1]!;
        const d = grid[j + 1]![i]!;
        const x = WORLD.x0 + i * dx;
        const y = WORLD.y0 + j * dy;
        const pts: Vec[] = [];
        if (a < level !== b < level) pts.push([x + lerp(a, b) * dx, y]);
        if (b < level !== c < level) pts.push([x + dx, y + lerp(b, c) * dy]);
        if (d < level !== c < level) pts.push([x + lerp(d, c) * dx, y + dy]);
        if (a < level !== d < level) pts.push([x, y + lerp(a, d) * dy]);
        if (pts.length === 2) segs.push([pts[0]!, pts[1]!]);
        else if (pts.length === 4) segs.push([pts[0]!, pts[1]!], [pts[2]!, pts[3]!]);
      }
    }
    return { level, segs };
  });
}

const ease = (k: number) => 1 - (1 - k) ** 3;
const clamp01 = (k: number) => Math.min(1, Math.max(0, k));
const lerpV = (a: Vec, b: Vec, k: number): Vec => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];

class SearchSpace {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private base = document.createElement("canvas");
  private iso = contours();
  private pal = readPalette();
  private w = 0;
  private h = 0;
  private dpr = 1;
  private scale = 1;
  private ox = 0;
  private oy = 0;
  private mode: Mode = "static";
  private start = 0;
  private raf = 0;
  private timer = 0;
  private autoplay = true;
  private reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  private ro: ResizeObserver;
  private io: IntersectionObserver;
  private started = false;
  private abort = new AbortController();

  constructor(private root: HTMLElement) {
    this.canvas = root.querySelector("canvas")!;
    this.ctx = this.canvas.getContext("2d")!;
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(this.canvas);
    this.io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting) && !this.started) {
          this.started = true;
          this.play("static");
        }
      },
      { threshold: 0.35 },
    );
    this.io.observe(root);

    const { signal } = this.abort;
    root.querySelectorAll<HTMLButtonElement>("[data-mode]").forEach((btn) =>
      btn.addEventListener(
        "click",
        () => {
          this.autoplay = false;
          this.started = true;
          this.play(btn.dataset.mode as Mode);
        },
        { signal },
      ),
    );
    root.querySelector("[data-replay]")?.addEventListener(
      "click",
      () => {
        this.started = true;
        this.play(this.mode);
      },
      { signal },
    );
    document.addEventListener(
      "themechange",
      () => {
        this.pal = readPalette();
        this.paintBase();
        this.frame(performance.now());
      },
      { signal },
    );
    this.resize();
  }

  destroy() {
    cancelAnimationFrame(this.raf);
    clearTimeout(this.timer);
    this.ro.disconnect();
    this.io.disconnect();
    this.abort.abort();
  }

  private resize() {
    const rect = this.canvas.getBoundingClientRect();
    if (!rect.width) return;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = rect.width;
    this.h = rect.height;
    this.canvas.width = Math.round(this.w * this.dpr);
    this.canvas.height = Math.round(this.h * this.dpr);
    const ww = WORLD.x1 - WORLD.x0;
    const wh = WORLD.y1 - WORLD.y0;
    this.scale = Math.min(this.w / ww, this.h / wh);
    this.ox = (this.w - ww * this.scale) / 2;
    this.oy = (this.h - wh * this.scale) / 2;
    this.paintBase();
    this.frame(performance.now());
  }

  private px([x, y]: Vec): Vec {
    return [this.ox + (x - WORLD.x0) * this.scale, this.h - (this.oy + (y - WORLD.y0) * this.scale)];
  }

  /** Static layer: landscape, iso-lines, hulls, experts and the optimum. */
  private paintBase() {
    const { base, pal } = this;
    base.width = this.canvas.width;
    base.height = this.canvas.height;
    const ctx = base.getContext("2d")!;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.w, this.h);

    // Low-res heat map, upscaled smoothly.
    const res = 4;
    const hw = Math.ceil(this.w / res);
    const hh = Math.ceil(this.h / res);
    const heat = new ImageData(hw, hh);
    const [r, g, b] = pal.heat;
    const maxA = pal.dark ? 0.34 : 0.22;
    for (let j = 0; j < hh; j++) {
      for (let i = 0; i < hw; i++) {
        const wx = WORLD.x0 + (i * res - this.ox) / this.scale;
        const wy = WORLD.y0 + (this.h - j * res - this.oy) / this.scale;
        const k = (j * hw + i) * 4;
        heat.data[k] = r;
        heat.data[k + 1] = g;
        heat.data[k + 2] = b;
        heat.data[k + 3] = Math.round(255 * maxA * Math.min(1, fitness([wx, wy])) ** 1.4);
      }
    }
    const tmp = document.createElement("canvas");
    tmp.width = hw;
    tmp.height = hh;
    tmp.getContext("2d")!.putImageData(heat, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(tmp, 0, 0, hw * res, hh * res);

    // Iso-lines.
    ctx.lineWidth = 1;
    for (const { level, segs } of this.iso) {
      ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${(pal.dark ? 0.18 : 0.14) + level * 0.3})`;
      ctx.beginPath();
      for (const [a, c] of segs) {
        const p = this.px(a);
        const q = this.px(c);
        ctx.moveTo(p[0], p[1]);
        ctx.lineTo(q[0], q[1]);
      }
      ctx.stroke();
    }

    // Affine hull: the whole line through the experts.
    const far0 = this.px(onLine(-4));
    const far1 = this.px(onLine(4));
    ctx.save();
    ctx.setLineDash([5, 6]);
    ctx.strokeStyle = pal.text3;
    ctx.globalAlpha = 0.7;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(far0[0], far0[1]);
    ctx.lineTo(far1[0], far1[1]);
    ctx.stroke();
    ctx.restore();

    // Convex hull: the segment between the extreme experts.
    const h0 = this.px(onLine(T_MIN));
    const h1 = this.px(onLine(T_MAX));
    ctx.save();
    ctx.lineCap = "round";
    ctx.strokeStyle = COLORS.expert;
    ctx.globalAlpha = 0.22;
    ctx.lineWidth = 16;
    ctx.beginPath();
    ctx.moveTo(h0[0], h0[1]);
    ctx.lineTo(h1[0], h1[1]);
    ctx.stroke();
    ctx.restore();

    // Labels for the hulls.
    const angle = Math.atan2(far1[1] - far0[1], far1[0] - far0[0]);
    const label = (text: string, at: Vec, dy: number, color: string) => {
      ctx.save();
      ctx.translate(at[0], at[1]);
      ctx.rotate(angle);
      ctx.fillStyle = color;
      ctx.font = `500 11px ${getComputedStyle(document.body).fontFamily}`;
      ctx.textAlign = "center";
      ctx.fillText(text, 0, dy);
      ctx.restore();
    };
    label(this.root.dataset.labelConvex ?? "convex hull", this.px(onLine((T_MIN + T_MAX) / 2 - 0.25)), 24, COLORS.expert);
    const affineText = this.root.dataset.labelAffine ?? "affine hull";
    ctx.font = `500 11px ${getComputedStyle(document.body).fontFamily}`;
    const halfSpan = (ctx.measureText(affineText).width / 2) * Math.cos(angle) + 10;
    let affineAt = this.px(onLine(T_MAX + 1.45));
    if (affineAt[0] + halfSpan > this.w) {
      const step = this.px(onLine(T_MAX + 1))[0] - this.px(onLine(T_MAX))[0];
      affineAt = this.px(onLine(T_MAX + 1.45 - (affineAt[0] + halfSpan - this.w) / step));
    }
    label(affineText, affineAt, 16, pal.text3);

    // Experts.
    EXPERTS.forEach((e, i) => {
      const [x, y] = this.px(e);
      ctx.fillStyle = COLORS.expert;
      ctx.strokeStyle = pal.bg;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = pal.text2;
      ctx.font = `italic 500 11px ${getComputedStyle(document.body).fontFamily}`;
      ctx.textAlign = "center";
      ctx.fillText(`θ${"₁₂₃₄₅₆₇"[i]}`, x, y - 11);
    });

    // Optimum.
    const [sx, sy] = this.px(STAR);
    const glow = ctx.createRadialGradient(sx, sy, 0, sx, sy, 28);
    glow.addColorStop(0, "rgba(245, 166, 35, 0.45)");
    glow.addColorStop(1, "rgba(245, 166, 35, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(sx, sy, 28, 0, Math.PI * 2);
    ctx.fill();
    this.star(ctx, sx, sy, 10, COLORS.star);
    ctx.fillStyle = pal.text;
    ctx.font = `italic 600 13px ${getComputedStyle(document.body).fontFamily}`;
    ctx.textAlign = "left";
    ctx.fillText("θ*", sx + 14, sy - 8);
  }

  private star(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
    ctx.save();
    ctx.translate(x, y);
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const rr = i % 2 ? r * 0.45 : r;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.restore();
  }

  private dot(p: Vec, r: number, fill: string, ring = true) {
    const { ctx } = this;
    const [x, y] = this.px(p);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
    if (ring) {
      ctx.lineWidth = 2;
      ctx.strokeStyle = this.pal.bg;
      ctx.stroke();
    }
  }

  private path(points: Vec[], color: string, width = 2, alpha = 1) {
    if (points.length < 2) return;
    const { ctx } = this;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.beginPath();
    points.forEach((p, i) => {
      const [x, y] = this.px(p);
      if (i) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
    });
    ctx.stroke();
    ctx.restore();
  }

  /** Label like θ_sub (subscript) or θ⁽ᵗ⁾; right-aligned when dx < 0. */
  private tag(p: Vec, text: string, color: string, dx = 10, dy = -10, sub = "") {
    const { ctx } = this;
    const [x, y] = this.px(p);
    const family = getComputedStyle(document.body).fontFamily;
    const main = `italic 600 13px ${family}`;
    const small = `500 9.5px ${family}`;
    ctx.font = main;
    const wMain = ctx.measureText(text).width;
    ctx.font = small;
    const wSub = sub ? ctx.measureText(sub).width + 1 : 0;
    const left = dx < 0 ? x + dx - wMain - wSub : x + dx;
    ctx.fillStyle = color;
    ctx.textAlign = "left";
    ctx.font = main;
    ctx.fillText(text, left, y + dy);
    if (sub) {
      ctx.font = small;
      ctx.fillText(sub, left + wMain + 1, y + dy + 4);
    }
  }

  play(mode: Mode) {
    this.mode = mode;
    this.start = performance.now();
    this.root.dataset.active = mode;
    this.root.querySelectorAll<HTMLButtonElement>("[data-mode]").forEach((b) => {
      b.setAttribute("aria-selected", String(b.dataset.mode === mode));
    });
    this.root.querySelectorAll<HTMLElement>("[data-caption]").forEach((c) => {
      c.hidden = c.dataset.caption !== mode;
    });
    cancelAnimationFrame(this.raf);
    clearTimeout(this.timer);
    if (this.reduced) {
      this.start = performance.now() - DURATION[mode] - 1;
      this.frame(performance.now());
      this.report(mode);
      return;
    }
    const tick = (now: number) => {
      const done = this.frame(now);
      if (!done) {
        this.raf = requestAnimationFrame(tick);
        return;
      }
      this.report(mode);
      if (this.autoplay) {
        const next = MODES[MODES.indexOf(mode) + 1];
        if (next) this.timer = window.setTimeout(() => this.autoplay && this.play(next), 1100);
        else this.autoplay = false;
      }
    };
    this.raf = requestAnimationFrame(tick);
  }

  private report(mode: Mode) {
    const row = this.root.querySelector<HTMLElement>(`[data-score="${mode}"]`);
    if (!row) return;
    const value = score(RESULT[mode]);
    row.style.setProperty("--v", value.toFixed(3));
    row.dataset.done = "";
    const out = row.querySelector("output");
    if (out) out.textContent = `${Math.round(value * 100)}%`;
  }

  /** Draw one frame; returns true once the current mode has finished animating. */
  private frame(now: number): boolean {
    const { ctx } = this;
    if (!this.w) return true;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.drawImage(this.base, 0, 0);
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    if (!this.started) return true;

    const elapsed = now - this.start;
    const k = clamp01(elapsed / DURATION[this.mode]);
    if (this.mode === "static") this.drawStatic(k);
    else if (this.mode === "swarms") this.drawSwarms(elapsed);
    else this.drawMergevolve(elapsed);
    return k >= 1;
  }

  private drawStatic(k: number) {
    const { path } = SIM.static;
    const n = Math.round(ease(k) * (path.length - 1));
    const color = this.pal.accent;
    // Expert vectors pulled into the merged model.
    const head = path[n]!;
    EXPERTS.forEach((e) => this.path([e, head], color, 1, 0.25 * (1 - k * 0.6)));
    this.path(path.slice(0, n + 1), color, 2.5);
    this.dot(head, 7, color);
    this.tag(head, "θ", color, 10, 22, "merge");
  }

  private drawSwarms(elapsed: number) {
    const { frames, best } = SIM.swarms;
    const f = Math.min(frames.length - 1, elapsed / 260);
    const i = Math.floor(f);
    const frac = ease(f - i);
    const a = frames[i]!;
    const b = frames[Math.min(i + 1, frames.length - 1)]!;
    a.forEach((p, j) => {
      const q = lerpV(p, b[j]!, frac);
      this.dot(q, 4.5, COLORS.swarms, false);
    });
    if (i >= frames.length - 1) {
      this.dot(best, 7, COLORS.swarms);
      this.tag(best, "θ", COLORS.swarms, 10, 22, "gbest");
    }
  }

  private drawMergevolve(elapsed: number) {
    const { init, mergeWeights, iterations, final } = SIM.mergevolve;
    const color = this.pal.accent2;
    const mergeT = 1200;

    if (elapsed < mergeT) {
      const k = ease(clamp01(elapsed / mergeT));
      EXPERTS.forEach((e, j) => {
        const w = mergeWeights[j]!;
        if (w <= 0) return;
        this.path([e, lerpV(e, init, k)], this.pal.accent, 1 + w * 6, 0.55);
      });
      if (k > 0.6) this.dot(init, 6.5, this.pal.accent);
      return;
    }

    const step = 420;
    const t = (elapsed - mergeT - 200) / step;
    const done = Math.max(0, Math.min(iterations.length, Math.floor(t)));
    const trail: Vec[] = [init, ...iterations.slice(0, done).map((it) => it.next)];

    this.dot(init, 5, this.pal.accent);
    this.tag(init, "θ⁽⁰⁾", this.pal.accent, 2, 26);

    let head = trail.at(-1)!;
    if (t >= 0 && done < iterations.length) {
      const it = iterations[done]!;
      const local = t - done;
      // Perturbations θ + σε, coloured by rank.
      const appear = clamp01(local / 0.35);
      it.samples.forEach(({ p, rank }) => {
        const strength = 1 - rank / it.samples.length;
        this.ctx.globalAlpha = appear * (0.25 + 0.75 * strength) * (1 - clamp01((local - 0.75) / 0.25));
        this.path([it.theta, p], color, 1, 0.5);
        this.dot(p, 2.2 + strength * 2.4, color, false);
        this.ctx.globalAlpha = 1;
      });
      head = lerpV(it.theta, it.next, ease(clamp01((local - 0.45) / 0.5)));
    }
    this.path([...trail, head], color, 2.5);
    this.dot(head, 7, color);
    if (done >= iterations.length) {
      this.dot(final, 7, color);
      this.tag(final, "θ⁽ᵀ⁾", color, -12, -12);
    }
  }
}

let instances: SearchSpace[] = [];

export function initSearchSpace() {
  instances.forEach((i) => i.destroy());
  instances = [...document.querySelectorAll<HTMLElement>("[data-search-space]")].map((el) => new SearchSpace(el));
}

document.addEventListener("astro:page-load", initSearchSpace);
document.addEventListener("astro:before-swap", () => {
  instances.forEach((i) => i.destroy());
  instances = [];
});
