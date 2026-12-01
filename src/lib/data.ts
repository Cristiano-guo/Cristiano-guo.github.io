import YAML from "yaml";
import { getCollection } from "astro:content";
import type { Bi } from "../i18n";
import profileRaw from "../data/profile.yaml?raw";
import newsRaw from "../data/news.yaml?raw";
import timelineRaw from "../data/timeline.yaml?raw";
import awardsRaw from "../data/awards.yaml?raw";

export interface Profile {
  name: { en: string; zh: string };
  seal: string;
  bibNames: string[];
  role: Bi;
  headline: Bi;
  statement: Bi;
  bio: Bi;
  nextChapter?: Bi;
  interests: { icon: "helix" | "molecule" | "network"; title: Bi; desc: Bi }[];
  email: string;
  avatar: string;
  cv?: string;
  location?: Bi;
  links: Partial<Record<"github" | "scholar" | "orcid" | "x" | "linkedin", string>>;
}

export interface NewsItem {
  date: string;
  en: string;
  zh?: string;
}

export interface TimelineItem {
  type: "education" | "research" | "internship";
  start: string;
  end?: string;
  title: Bi;
  org: Bi;
  desc?: Bi;
  logo?: string;
}

export interface Award {
  year?: number | string;
  title: Bi;
  org?: Bi;
  logo?: string;
}

export const profile = YAML.parse(profileRaw) as Profile;

export const news = ((YAML.parse(newsRaw) ?? []) as NewsItem[])
  .map((n) => ({ ...n, date: String(n.date) }))
  .sort((a, b) => b.date.localeCompare(a.date));

export const timeline = ((YAML.parse(timelineRaw) ?? []) as TimelineItem[])
  .map((t) => ({ ...t, start: String(t.start), end: t.end ? String(t.end) : "" }))
  .sort((a, b) => b.start.localeCompare(a.start));

export const awards = ((YAML.parse(awardsRaw) ?? []) as Award[]).sort(
  (a, b) => (Number(b.year) || 0) - (Number(a.year) || 0),
);

const SOCIAL_LABELS: Record<string, string> = {
  github: "GitHub",
  scholar: "Google Scholar",
  orcid: "ORCID",
  x: "X",
  linkedin: "LinkedIn",
};

export const socialLinks = Object.entries(profile.links ?? {})
  .filter(([, url]) => Boolean(url))
  .map(([kind, url]) => ({
    kind: kind as keyof Profile["links"],
    url: url as string,
    label: SOCIAL_LABELS[kind] ?? kind,
  }));

export async function getProjects() {
  const items = await getCollection("projects", ({ data }) => !data.draft);
  return items.sort((a, b) => a.data.order - b.data.order || +b.data.date - +a.data.date);
}

export async function getPosts() {
  const items = await getCollection("blog", ({ data }) => !data.draft);
  return items.sort((a, b) => +b.data.date - +a.data.date);
}
