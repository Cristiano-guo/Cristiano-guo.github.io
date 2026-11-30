type Pref = "light" | "dark" | "system";

declare global {
  interface Window {
    __theme: { get(): Pref; set(pref: Pref): void; apply(): void };
  }
}

const ORDER: Pref[] = ["system", "light", "dark"];

/** Set the theme with a circular reveal originating from the pointer (View Transitions API). */
export function setTheme(pref: Pref, origin?: { x: number; y: number }) {
  const before = document.documentElement.dataset.theme;
  const run = () => window.__theme.set(pref);
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (!document.startViewTransition || reduced) return run();

  // Only animate when the visible theme actually changes.
  const willBeDark =
    pref === "dark" || (pref === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  if ((willBeDark ? "dark" : "light") === before) return run();

  const x = origin?.x ?? window.innerWidth - 40;
  const y = origin?.y ?? 26;
  const r = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));

  document.documentElement.classList.add("theme-transition");
  const transition = document.startViewTransition(run);
  transition.ready
    .then(() => {
      document.documentElement.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
        { duration: 650, easing: "cubic-bezier(0.25, 0.1, 0.25, 1)", pseudoElement: "::view-transition-new(root)" },
      );
    })
    .catch(() => {});
  transition.finished.finally(() => document.documentElement.classList.remove("theme-transition"));
}

export function toggleTheme() {
  const dark = document.documentElement.dataset.theme === "dark";
  setTheme(dark ? "light" : "dark");
}

export function cycleTheme(e?: MouseEvent): Pref {
  const current = window.__theme.get();
  const next = ORDER[(ORDER.indexOf(current) + 1) % ORDER.length];
  setTheme(next, e ? { x: e.clientX, y: e.clientY } : undefined);
  return next;
}
