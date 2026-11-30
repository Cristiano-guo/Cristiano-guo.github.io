/**
 * Hero interactions:
 *  - mouse parallax on the hill layers and the sun/moon
 *  - keynote-style fade/scale of the title while scrolling
 *  - a DNA double helix drawn as the reflection on the lake surface (canvas)
 */

type RGB = string; // "r, g, b"

interface Ring {
  x: number;
  y: number;
  r: number;
  life: number;
}

let teardown: (() => void) | undefined;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (e0: number, e1: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

export function initHero() {
  teardown?.();
  teardown = undefined;

  const hero = document.querySelector<HTMLElement>("[data-hero]");
  const canvas = hero?.querySelector<HTMLCanvasElement>("[data-helix]");
  const ctx = canvas?.getContext("2d");
  if (!hero || !canvas || !ctx) return;

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const content = hero.querySelector<HTMLElement>(".hero-content");
  const scene = hero.querySelector<HTMLElement>("[data-scene]");
  const parallax = [...hero.querySelectorAll<HTMLElement>("[data-depth]")].map((el) => ({
    el,
    depth: Number(el.dataset.depth),
  }));

  // ---------- Colors ----------
  let colA: RGB = "42, 121, 128";
  let colB: RGB = "217, 130, 139";
  let colRipple: RGB = "63, 107, 112";
  const readColors = () => {
    const cs = getComputedStyle(document.documentElement);
    colA = cs.getPropertyValue("--strand-a").trim() || colA;
    colB = cs.getPropertyValue("--strand-b").trim() || colB;
    colRipple = cs.getPropertyValue("--ripple").trim() || colRipple;
  };
  readColors();

  // ---------- Canvas sizing ----------
  let W = 0;
  let H = 0;
  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = rect.width;
    H = rect.height;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (reduced) draw(0);
  };

  // Shimmering water streaks
  const streaks = Array.from({ length: 36 }, () => ({
    x: Math.random(),
    y: Math.random(),
    len: 12 + Math.random() * 60,
    speed: 0.004 + Math.random() * 0.01,
    phase: Math.random() * Math.PI * 2,
  }));

  // ---------- Pointer state ----------
  const pointer = { x: 0.5, y: 0.5, cx: -1e4, cy: -1e4, active: 0, target: 0 };
  const eased = { px: 0, py: 0 };
  const rings: Ring[] = [];
  let lastRing = { x: -1e4, y: -1e4, t: 0 };

  const onPointerMove = (e: PointerEvent) => {
    pointer.x = e.clientX / window.innerWidth;
    pointer.y = e.clientY / window.innerHeight;
    const rect = canvas.getBoundingClientRect();
    pointer.cx = e.clientX - rect.left;
    pointer.cy = e.clientY - rect.top;
    const inside = pointer.cx >= 0 && pointer.cx <= W && pointer.cy >= -60 && pointer.cy <= H;
    pointer.target = inside ? 1 : 0;
    const now = performance.now();
    if (inside && pointer.cy > 0 && Math.hypot(pointer.cx - lastRing.x, pointer.cy - lastRing.y) > 70 && now - lastRing.t > 120) {
      rings.push({ x: pointer.cx, y: pointer.cy, r: 2, life: 1 });
      if (rings.length > 8) rings.shift();
      lastRing = { x: pointer.cx, y: pointer.cy, t: now };
    }
  };
  const onPointerLeave = () => (pointer.target = 0);

  // ---------- Drawing ----------
  function draw(time: number) {
    if (!ctx || !W || !H) return;
    ctx.clearRect(0, 0, W, H);
    const t = time / 1000;

    // Water streaks
    for (const s of streaks) {
      const x = ((s.x + t * s.speed) % 1) * W;
      const y = (0.08 + s.y * 0.85) * H;
      const a = (0.06 + 0.08 * (0.5 + 0.5 * Math.sin(t * 1.4 + s.phase))) * (1 - s.y * 0.6);
      ctx.strokeStyle = `rgba(${colRipple}, ${a})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + s.len * (1 - s.y * 0.5), y);
      ctx.stroke();
    }

    // Double helix
    const period = Math.min(320, Math.max(170, W / 4.6));
    const k = (Math.PI * 2) / period;
    const cy = H * 0.4;
    const baseAmp = Math.min(H * 0.17, 46);
    const flow = t * 0.55;
    const hover = pointer.active;

    const amp = (x: number) => baseAmp * (1 + 0.55 * hover * Math.exp(-(((x - pointer.cx) / 140) ** 2)));
    const wobble = (x: number) => Math.sin(x * 0.045 + t * 2.1) * 1.4 + Math.sin(x * 0.013 - t * 0.9) * 2.2;
    const fade = (x: number) => smooth(0, W * 0.22, x) * smooth(W, W * 0.78, x);

    const step = 4;
    for (const strand of [0, Math.PI]) {
      const color = strand === 0 ? colA : colB;
      let px = 0;
      let py = cy + amp(0) * Math.sin(flow + strand) + wobble(0);
      for (let x = step; x <= W; x += step) {
        const phase = k * x + flow + strand;
        const y = cy + amp(x) * Math.sin(phase) + wobble(x);
        const depth = (Math.cos(phase) + 1) / 2; // 1 = front
        const a = fade(x) * (0.18 + 0.62 * depth);
        if (a > 0.01) {
          ctx.strokeStyle = `rgba(${color}, ${a})`;
          ctx.lineWidth = 0.8 + depth * 1.6;
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(x, y);
          ctx.stroke();
        }
        px = x;
        py = y;
      }
    }

    // Base pairs (rungs) and nucleotides
    const rungGap = period / 10;
    const offset = ((flow / k) % rungGap) - rungGap;
    for (let x = offset; x <= W + rungGap; x += rungGap) {
      const phase = k * x + flow;
      const y1 = cy + amp(x) * Math.sin(phase) + wobble(x);
      const y2 = cy + amp(x) * Math.sin(phase + Math.PI) + wobble(x);
      const f = fade(x);
      if (f < 0.01) continue;
      const spread = Math.abs(Math.sin(phase));
      const grad = ctx.createLinearGradient(x, y1, x, y2);
      grad.addColorStop(0, `rgba(${colA}, ${0.32 * f * spread})`);
      grad.addColorStop(1, `rgba(${colB}, ${0.32 * f * spread})`);
      ctx.strokeStyle = grad;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, y1);
      ctx.lineTo(x, y2);
      ctx.stroke();

      const d1 = (Math.cos(phase) + 1) / 2;
      const d2 = 1 - d1;
      ctx.fillStyle = `rgba(${colA}, ${f * (0.25 + 0.65 * d1)})`;
      ctx.beginPath();
      ctx.arc(x, y1, 1.2 + d1 * 1.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(${colB}, ${f * (0.25 + 0.65 * d2)})`;
      ctx.beginPath();
      ctx.arc(x, y2, 1.2 + d2 * 1.6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Ripple rings (perspective ellipses)
    for (const ring of rings) {
      ctx.strokeStyle = `rgba(${colRipple}, ${0.35 * ring.life})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(ring.x, ring.y, ring.r, ring.r * 0.26, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // ---------- Loop ----------
  let raf = 0;
  let last = performance.now();
  let visible = true;

  const tick = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    pointer.active = lerp(pointer.active, pointer.target, 0.06);
    for (const ring of rings) {
      ring.r += dt * 46;
      ring.life -= dt * 0.55;
    }
    while (rings.length && rings[0].life <= 0) rings.shift();

    // Mouse parallax
    eased.px = lerp(eased.px, pointer.x - 0.5, 0.06);
    eased.py = lerp(eased.py, pointer.y - 0.5, 0.06);
    for (const { el, depth } of parallax) {
      el.style.transform = `translate3d(${(-eased.px * depth * 36).toFixed(2)}px, ${(-eased.py * depth * 6).toFixed(2)}px, 0)`;
    }

    // Scroll-driven keynote fade
    const p = Math.min(1, Math.max(0, window.scrollY / (hero.offsetHeight * 0.6)));
    if (content) {
      content.style.opacity = String(1 - p * 1.1);
      content.style.transform = `translate3d(0, ${(-p * 60).toFixed(1)}px, 0) scale(${(1 - p * 0.06).toFixed(4)})`;
    }
    if (scene) scene.style.transform = `translate3d(0, ${(window.scrollY * 0.18).toFixed(1)}px, 0)`;

    draw(now);
    if (visible && !document.hidden) raf = requestAnimationFrame(tick);
  };

  const start = () => {
    cancelAnimationFrame(raf);
    last = performance.now();
    raf = requestAnimationFrame(tick);
  };

  const io = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible && !reduced) start();
  });

  const onVisibility = () => {
    if (!document.hidden && visible && !reduced) start();
  };
  const onTheme = () => {
    readColors();
    if (reduced) draw(0);
  };

  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();
  document.addEventListener("themechange", onTheme);

  if (reduced) {
    draw(0);
  } else {
    io.observe(hero);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("pointerleave", onPointerLeave);
    document.addEventListener("visibilitychange", onVisibility);
  }

  teardown = () => {
    cancelAnimationFrame(raf);
    io.disconnect();
    ro.disconnect();
    window.removeEventListener("pointermove", onPointerMove);
    document.removeEventListener("pointerleave", onPointerLeave);
    document.removeEventListener("visibilitychange", onVisibility);
    document.removeEventListener("themechange", onTheme);
  };
}

document.addEventListener("astro:before-swap", () => {
  teardown?.();
  teardown = undefined;
});
