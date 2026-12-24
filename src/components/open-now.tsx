import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowUpRight } from "@phosphor-icons/react/dist/ssr";
import type { OpenProgram } from "@/lib/types";
import { formatDate } from "@/lib/data";
import { STIPEND, usd } from "@/lib/stipend";
import { ShowAllOpen } from "./show-all-open";

/** Cards shown in the row; in LFX season hundreds can be open, so the rest go behind "See all". */
const MAX = 8;

/**
 * Programs accepting applications right now (soonest deadline first), then programs LFX has
 * already listed for the next term (soonest opening first).
 */
export function OpenNow({
  programs,
  upcoming,
  acceptingOrgs,
  soonOrgs,
}: {
  programs: OpenProgram[];
  upcoming: OpenProgram[];
  acceptingOrgs: number;
  /** orgs with at least one program opening soon */
  soonOrgs: number;
}) {
  if (programs.length === 0 && upcoming.length === 0) {
    return (
      <p className="mt-10 rounded-xl border border-dashed border-line-strong px-4 py-3 text-sm text-muted">
        No program is accepting applications right now. New terms show up here the day after LFX lists them.
      </p>
    );
  }
  return (
    <>
      {programs.length > 0 && (
        <section aria-labelledby="open-now" className="mt-12">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <h2 id="open-now" className="font-display text-xl font-semibold tracking-tight">
              Open for applications{" "}
              <span className="font-sans text-base font-medium tabular-nums text-muted">({programs.length})</span>
            </h2>
            {acceptingOrgs > 0 && <ShowAllOpen count={acceptingOrgs} />}
          </div>
          <p className="mt-1 text-sm text-muted">Closing soonest first.</p>
          <ProgramRow programs={programs} kind="open" />
        </section>
      )}

      {upcoming.length > 0 && (
        <section aria-labelledby="opening-soon" className="mt-10">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <h2 id="opening-soon" className="font-display text-xl font-semibold tracking-tight">
              Opening soon{" "}
              <span className="font-sans text-base font-medium tabular-nums text-muted">({upcoming.length})</span>
            </h2>
            {soonOrgs > 0 && <ShowAllOpen count={soonOrgs} event="lfx:show-soon" label="opening soon" />}
          </div>
          <p className="mt-1 text-sm text-muted">
            Already listed on LFX for the next term. Read the project now, so you are ready on day one.
          </p>
          <ProgramRow programs={upcoming} kind="soon" />
        </section>
      )}

      <StipendNote className="mt-4" />
    </>
  );
}

function ProgramRow({ programs, kind }: { programs: OpenProgram[]; kind: "open" | "soon" }) {
  return (
    <ul className="scroll-quiet relative -mx-1 mt-4 flex snap-x gap-3 overflow-x-auto px-1 pb-1">
      {programs.slice(0, MAX).map((p) => (
        <li
          key={p.id}
          className="flex w-[280px] shrink-0 snap-start flex-col rounded-xl border border-line bg-surface p-4 shadow-card"
        >
          <Link href={`/org/${p.orgSlug}/`} className="truncate text-[13px] text-muted hover:text-accent">
            {p.orgName}
          </Link>
          <a
            href={p.url}
            target="_blank"
            rel="noreferrer"
            className="mt-2 line-clamp-2 font-semibold leading-snug hover:text-accent"
          >
            {p.title}
            <ArrowUpRight size={14} weight="bold" className="ml-1 inline align-baseline" aria-hidden="true" />
            <span className="sr-only"> (opens on LFX)</span>
          </a>
          <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-4 text-[13px] text-muted">
            {kind === "soon" && p.appsOpen ? (
              <span>
                Opens <time dateTime={p.appsOpen}>{formatDate(p.appsOpen)}</time>
                {p.appsClose && (
                  <>
                    {" · "}
                    closes <time dateTime={p.appsClose}>{formatDate(p.appsClose)}</time>
                  </>
                )}
              </span>
            ) : kind === "open" && p.appsClose ? (
              <span>
                Closes <time dateTime={p.appsClose}>{formatDate(p.appsClose)}</time>
              </span>
            ) : (
              <span />
            )}
            <PaidTag paid={p.paid} upcoming={kind === "soon" && !p.unpaidInTitle} />
          </div>
        </li>
      ))}
    </ul>
  );
}

/** What a mentee receives under LFX's country table (programs starting on or after 1 July 2026). */
export function StipendNote({ className = "", children }: { className?: string; children?: ReactNode }) {
  return (
    <p className={`text-[13px] leading-relaxed text-muted ${className}`}>
      {children ? <>{children} </> : null}
      For programs starting on or after 1 July 2026, LFX sets each mentee&apos;s stipend by country: {usd(STIPEND.min)} to{" "}
      {usd(STIPEND.max)} (India: {usd(STIPEND.india)}).{" "}
      <a href={STIPEND.url} target="_blank" rel="noreferrer" className="font-medium text-accent underline-offset-4 hover:underline">
        Stipend table
        <ArrowUpRight size={12} weight="bold" className="ml-0.5 inline align-baseline" aria-hidden="true" />
        <span className="sr-only"> (opens on LFX)</span>
      </a>
    </p>
  );
}

export function PaidTag({
  paid,
  amountUsd,
  upcoming,
}: {
  paid: boolean | null;
  amountUsd?: number | null;
  /** listed but not open yet: sponsors are usually added later, so "no sponsor yet" is not "unpaid" */
  upcoming?: boolean;
}) {
  if (upcoming && paid !== true)
    return <span className="rounded-md border border-line px-2 py-0.5 text-xs font-medium text-muted">Pay not listed yet</span>;
  if (paid === true)
    return (
      <span
        className="rounded-md bg-accent-soft px-2 py-0.5 text-xs font-semibold text-accent"
        title={amountUsd ? "Sponsor funding LFX lists for this program, usually one mentee's stipend" : undefined}
      >
        Paid{amountUsd ? ` · ${usd(amountUsd)} funded` : ""}
      </span>
    );
  if (paid === false)
    return <span className="rounded-md border border-line px-2 py-0.5 text-xs font-medium text-muted">Unpaid</span>;
  return <span className="rounded-md border border-line px-2 py-0.5 text-xs font-medium text-muted">Pay unknown</span>;
}
