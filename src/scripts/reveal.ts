let observer: IntersectionObserver | undefined;

/** Fade-up elements marked with [data-reveal] as they enter the viewport. */
export function initReveal() {
  observer?.disconnect();
  const items = document.querySelectorAll<HTMLElement>("[data-reveal]:not(.is-visible)");
  if (!("IntersectionObserver" in window)) {
    items.forEach((el) => el.classList.add("is-visible"));
    return;
  }
  observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add("is-visible");
        observer?.unobserve(entry.target);
      }
    },
    // threshold 0: very tall elements (e.g. the CV sheet) may never reach a higher ratio
    { rootMargin: "0px 0px -10% 0px", threshold: 0 },
  );
  items.forEach((el) => observer!.observe(el));
}
