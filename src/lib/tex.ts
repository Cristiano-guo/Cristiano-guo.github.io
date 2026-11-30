import katex from "katex";

/** Render LaTeX to static HTML at build time (no client-side JS). */
export function tex(source: string, display = false): string {
  return katex.renderToString(source, { displayMode: display, throwOnError: false, strict: "ignore" });
}
