import en from "./en.json";
import zh from "./zh.json";

export type Lang = "en" | "zh";
export type UIKey = keyof typeof en;
export type Bi = string | { en?: string; zh?: string };

export const LANGS: Lang[] = ["en", "zh"];
const dicts: Record<Lang, Record<string, string>> = { en, zh };

export function useT(lang: Lang) {
  return (key: UIKey): string => dicts[lang][key] ?? en[key] ?? key;
}

/** Pick the right language from a bilingual field, falling back to the other one. */
export function pick(value: Bi | undefined | null, lang: Lang): string {
  if (value == null) return "";
  if (typeof value === "string") return value;
  return value[lang] ?? value.en ?? value.zh ?? "";
}

/** Static paths for routes under `src/pages/[...lang]/`. */
export function langPaths() {
  return LANGS.map((lang) => ({
    params: { lang: lang === "en" ? undefined : lang },
    props: { lang },
  }));
}

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

/** Prefix a site-root path with the configured base. */
export function withBase(path: string): string {
  if (/^(https?:|mailto:|#)/.test(path)) return path;
  const p = path.startsWith("/") ? path : `/${path}`;
  return `${BASE}${p}` || "/";
}

/** Localized internal link, e.g. href("zh", "/publications") -> "/zh/publications". */
export function href(lang: Lang, path = "/"): string {
  const p = path.startsWith("/") ? path : `/${path}`;
  if (lang === "en") return withBase(p);
  return withBase(p === "/" ? "/zh/" : `/zh${p}`);
}

/** Same page in the other language. */
export function switchLangHref(pathname: string, to: Lang): string {
  let p = BASE && pathname.startsWith(BASE) ? pathname.slice(BASE.length) : pathname;
  if (!p.startsWith("/")) p = `/${p}`;
  p = p.replace(/^\/zh(?=\/|$)/, "") || "/";
  return href(to, p);
}

export function otherLang(lang: Lang): Lang {
  return lang === "en" ? "zh" : "en";
}

export function formatDate(date: string | Date, lang: Lang, style: "day" | "month" = "day"): string {
  const monthOnly = typeof date === "string" && date.length === 7;
  const d = typeof date === "string" ? new Date(monthOnly ? `${date}-01` : date) : date;
  if (Number.isNaN(d.getTime())) return String(date);
  const opts: Intl.DateTimeFormatOptions =
    style === "day" && !monthOnly ? { year: "numeric", month: "short", day: "numeric" } : { year: "numeric", month: "short" };
  return d.toLocaleDateString(lang === "zh" ? "zh-CN" : "en-US", { ...opts, timeZone: "UTC" });
}
