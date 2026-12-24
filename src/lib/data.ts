import "server-only";
import raw from "@/data/site.json";
import { skillKey, skillKeysFor, skillNamer } from "./skills";
import type { OpenProgram, Org, OrgSummary, Program, SiteData } from "./types";

/**
 * The crawl keeps skills as LFX lists them ("GO", "Golang", "go" ...). Merge the spellings
 * once here, then rebuild each org's top skills and the site-wide skill counts from the
 * merged names, so a "Go" filter finds every Go org.
 */
function normalizeSkills(data: SiteData): SiteData {
  const name = skillNamer(data.orgs.flatMap((o) => o.programs.flatMap((p) => p.skills)));
  const orgCount = new Map<string, { name: string; n: number }>();
  const orgs = data.orgs.map((o) => {
    const programs = o.programs.map((p) => ({ ...p, skills: [...new Set(p.skills.map(name))] }));
    const uses = new Map<string, number>();
    for (const p of programs) for (const s of p.skills) uses.set(s, (uses.get(s) ?? 0) + 1);
    for (const s of uses.keys()) {
      const k = skillKey(s);
      const cur = orgCount.get(k) ?? { name: s, n: 0 };
      cur.n++;
      orgCount.set(k, cur);
    }
    const skills = [...uses.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([s]) => s)
      .slice(0, 12);
    return { ...o, programs, skills };
  });
  const skills = [...orgCount.values()]
    .sort((a, b) => b.n - a.n || a.name.localeCompare(b.name))
    .slice(0, 60)
    .map((s) => ({ name: s.name, orgs: s.n }));
  return { ...data, orgs, skills };
}

const site = normalizeSkills(raw as SiteData);

export function getSite() {
  return site;
}

export function getOrg(slug: string): Org | undefined {
  return site.orgs.find((o) => o.slug === slug);
}

const clip = (s: string, n: number) => (s.length <= n ? s : `${s.slice(0, s.lastIndexOf(" ", n) > 0 ? s.lastIndexOf(" ", n) : n)}…`);

/** The crawl date stands in for "now", since the site is built ahead of time. */
const NOW = site.fetchedAt;

/**
 * A program LFX has listed that does not take applications yet: marked "open-soon", or (not
 * accepting) with a term whose applications open after the crawl. The home strip, the org
 * badge and the program label all use this one rule.
 */
export function isOpeningSoon(p: Program): boolean {
  return p.status === "open-soon" || (p.status !== "acceptance" && p.terms.some((t) => !!t.appsOpen && t.appsOpen > NOW));
}

/** The title itself says unpaid, so pay is settled even before a sponsor is listed. */
export const unpaidInTitle = (p: Program) => /\bunpaid\b/i.test(p.fullName);

/** The term whose applications open next, for "Opens ..." dates. */
export const nextOpeningTerm = (p: Program) => p.terms.find((t) => !!t.appsOpen && t.appsOpen > NOW) ?? p.terms[0];

/** Years in which the org had a term that has already started (listed future terms don't count yet). */
function yearsRun(o: Org): number[] {
  const ys = new Set<number>();
  for (const p of o.programs)
    for (const t of p.terms) if (t.startsAt && t.startsAt <= NOW) ys.add(Number(t.startsAt.slice(0, 4)));
  return [...ys].sort((a, b) => a - b);
}

/**
 * The last five full LFX seasons in a row, e.g. 2022 to 2026. A year counts once its last
 * term (September) has started and it has 50+ programs, so a new year with only its spring
 * listings stays out until the autumn term begins.
 */
export function getSteadyYears(): number[] {
  const perYear = new Map<number, number>();
  const autumnStarted = new Set<number>();
  for (const o of site.orgs)
    for (const p of o.programs) {
      for (const y of p.years) perYear.set(y, (perYear.get(y) ?? 0) + 1);
      for (const t of p.terms) {
        if (!t.startsAt || t.startsAt > NOW) continue;
        if (Number(t.startsAt.slice(5, 7)) >= 9) autumnStarted.add(Number(t.startsAt.slice(0, 4)));
      }
    }
  const full = [...perYear.entries()]
    .filter(([y, n]) => n >= 50 && autumnStarted.has(y))
    .map(([y]) => y)
    .sort((a, b) => a - b);
  // Keep only the unbroken run that ends with the newest full year.
  const run: number[] = [];
  for (let i = full.length - 1; i >= 0 && run.length < 5; i--) {
    if (run.length && full[i] !== run[0] - 1) break;
    run.unshift(full[i]);
  }
  return run;
}

const STEADY = getSteadyYears();

/** Back-to-back years ending with the newest full season (0 if the org missed that season). */
function streak(ran: number[], end: number | undefined) {
  if (end === undefined) return 0;
  let n = 0;
  for (let y = end; ran.includes(y); y--) n++;
  return n;
}

export function getOrgSummaries(): OrgSummary[] {
  return site.orgs.map((o) => {
    const ran = yearsRun(o);
    // The client rebuilds keys for the top skills itself; send only the ones beyond those.
    const topKeys = new Set(o.skills.flatMap(skillKeysFor));
    const allKeys = new Set(o.programs.flatMap((p) => p.skills.flatMap(skillKeysFor)));
    return {
      slug: o.slug,
      name: o.name,
      foundation: o.foundation,
      logoUrl: o.logoUrl,
      latest: o.programs[0] ? { title: clip(o.programs[0].title, 110), year: o.programs[0].years.at(-1) ?? null } : null,
      years: o.years,
      paidYears: [...new Set(o.programs.filter((p) => p.paid).flatMap((p) => p.years))].sort(),
      skills: o.skills, // top skills, shown on the card
      extraSkillKeys: [...allKeys].filter((k) => !topKeys.has(k)),
      programCount: o.programCount,
      paidCount: o.paidCount,
      menteeCount: o.menteeCount,
      accepting: o.accepting,
      openingSoon: o.programs.some(isOpeningSoon),
      inProgress: o.programs.some((p) => p.status === "in-progress"),
      lastActive: o.lastActive,
      yearsRun: ran.length,
      streak: streak(ran, STEADY.at(-1)),
    };
  });
}

/**
 * Older program titles for search, loaded by the browser only when someone searches
 * (served as /search-index.json), so the home page stays light. The latest title is
 * already on each card, so it is left out here.
 */
export function getSearchIndex(): Record<string, [string, number | null][]> {
  const out: Record<string, [string, number | null][]> = {};
  for (const o of site.orgs) {
    const older = o.programs.slice(1).map((p): [string, number | null] => [clip(p.title, 110), p.years.at(-1) ?? null]);
    if (older.length) out[o.slug] = older;
  }
  return out;
}

function toOpenProgram(o: Org, p: Program, term: Program["terms"][number] | undefined): OpenProgram {
  return {
    id: p.id,
    title: p.title,
    url: p.url,
    orgSlug: o.slug,
    orgName: o.name,
    term: term?.name ?? null,
    appsOpen: term?.appsOpen ?? null,
    appsClose: term?.appsClose ?? null,
    paid: p.paid,
    unpaidInTitle: unpaidInTitle(p),
    skills: p.skills.slice(0, 4),
  };
}

/** Programs accepting applications, soonest deadline first. */
export function getOpenPrograms(): OpenProgram[] {
  const out: OpenProgram[] = [];
  for (const o of site.orgs) {
    for (const p of o.programs) {
      if (p.status !== "acceptance") continue;
      out.push(toOpenProgram(o, p, p.terms.find((t) => t.status === "open") ?? p.terms[0]));
    }
  }
  return out.sort((a, b) => (a.appsClose ?? "9999").localeCompare(b.appsClose ?? "9999"));
}

/** Programs listed on LFX that open for applications later, soonest opening first. */
export function getUpcomingPrograms(): OpenProgram[] {
  const out: OpenProgram[] = [];
  for (const o of site.orgs) for (const p of o.programs) if (isOpeningSoon(p)) out.push(toOpenProgram(o, p, nextOpeningTerm(p)));
  return out.sort(
    (a, b) => (a.appsOpen ?? "9999").localeCompare(b.appsOpen ?? "9999") || a.orgName.localeCompare(b.orgName),
  );
}

export function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}
