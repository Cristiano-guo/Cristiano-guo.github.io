import { parse } from "@retorquere/bibtex-parser/js";
import bibRaw from "../data/publications.bib?raw";
import { profile } from "./data";
import { withBase } from "../i18n";

export interface Author {
  name: string;
  me: boolean;
  equal: boolean;
}

export interface Publication {
  key: string;
  title: string;
  authors: Author[];
  venue: string;
  year: string;
  abbr: string;
  selected: boolean;
  award: string;
  teaser?: string;
  links: { kind: "pdf" | "code" | "project" | "video"; url: string }[];
  bibtex: string;
}

const CUSTOM_FIELDS = ["abbr", "selected", "teaser", "pdf", "code", "project", "video", "award", "equal"];

const norm = (s: string) => s.toLowerCase().replace(/[^a-z\u4e00-\u9fff]/g, "");
const stripTags = (s: string) => s.replace(/<[^>]+>/g, "");

type Creator = { firstName?: string; lastName?: string; name?: string };

function creatorName(c: Creator): string {
  if (c.name) return c.name;
  return [c.firstName, c.lastName].filter(Boolean).join(" ");
}

function cleanBibtex(input: string): string {
  const field = new RegExp(`^\\s*(${CUSTOM_FIELDS.join("|")})\\s*=.*$\\n?`, "gim");
  return input
    .replace(field, "")
    .replace(/,(\s*)\}\s*$/, "$1}")
    .trim();
}

function load(): Publication[] {
  const library = parse(bibRaw, { sentenceCase: false, english: false });
  const myNames = new Set((profile.bibNames ?? []).map(norm));

  return library.entries
    .map((entry, index) => {
      const f = entry.fields as Record<string, unknown>;
      const str = (k: string) => (typeof f[k] === "string" ? stripTags(f[k] as string).trim() : "");
      const equalNames = new Set(str("equal").split(",").map(norm).filter(Boolean));

      const authors = ((f.author as Creator[]) ?? []).map((c) => {
        const name = creatorName(c);
        const key = norm(name);
        return { name, me: myNames.has(key), equal: equalNames.has(key) };
      });

      const links = (["project", "pdf", "code", "video"] as const)
        .filter((k) => str(k))
        .map((kind) => ({ kind, url: str(kind) }));

      const teaser = str("teaser");
      return {
        index,
        key: entry.key,
        title: str("title"),
        authors,
        venue: str("booktitle") || str("journal") || str("publisher") || str("howpublished"),
        year: str("year"),
        abbr: str("abbr"),
        selected: str("selected").toLowerCase() === "true",
        award: str("award"),
        teaser: teaser ? withBase(teaser) : undefined,
        links,
        bibtex: cleanBibtex(entry.input ?? ""),
      };
    })
    .sort((a, b) => Number(b.year) - Number(a.year) || a.index - b.index)
    .map(({ index: _index, ...pub }) => pub);
}

export const publications = load();
export const selectedPublications = publications.filter((p) => p.selected);

export function publicationsByYear() {
  const groups = new Map<string, Publication[]>();
  for (const p of publications) {
    const list = groups.get(p.year) ?? [];
    list.push(p);
    groups.set(p.year, list);
  }
  return [...groups.entries()];
}
