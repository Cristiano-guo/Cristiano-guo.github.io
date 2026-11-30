import { href, type Lang } from "../i18n";

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const CJK = /[\u3000-\u303f\u4e00-\u9fff\uff00-\uffef]/;

/** Join soft-wrapped lines; no space is inserted between CJK characters. */
function unwrap(text: string): string {
  return text
    .trim()
    .split("\n")
    .map((l) => l.trim())
    .reduce((acc, line) => {
      if (!acc) return line;
      const glue = CJK.test(acc.at(-1) ?? "") || CJK.test(line[0] ?? "") ? "" : " ";
      return acc + glue + line;
    }, "");
}

/**
 * Minimal inline markdown: **bold**, *italic* and [text](url).
 * Site paths like "/projects/x" are localized for `lang`.
 */
export function inlineMd(text: string, lang: Lang = "en"): string {
  return escapeHtml(unwrap(text))
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.+?)\*/g, "<em>$1</em>")
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label: string, url: string) => {
      const external = /^https?:/.test(url);
      const target = url.startsWith("/") ? href(lang, url) : url;
      return `<a href="${target}"${external ? ' target="_blank" rel="noopener"' : ""}>${label}</a>`;
    });
}

export function stripMd(text: string): string {
  return unwrap(text)
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/\*(.+?)\*/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1");
}
