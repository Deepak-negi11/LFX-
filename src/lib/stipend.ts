/**
 * LFX mentee stipends since 1 July 2026: a $6,000 base adjusted for each country's cost of
 * living (PPP), at least $1,000 and at most $6,600, paid in two halves (midterm and final).
 * Source: LFX "Stipend Amounts by Country", last updated 27 Oct 2026. Re-check when LFX
 * announces a new table.
 */
export const STIPEND = {
  min: 1000,
  max: 6600,
  india: 1300,
  url: "https://mentorship.linuxfoundation.org/docs/stipends/stipend-amounts",
  checked: "Oct 2026",
} as const;

export const usd = (n: number) => `$${n.toLocaleString("en-US")}`;
