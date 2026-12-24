import { getSearchIndex } from "@/lib/data";

// Written once at build time as out/search-index.json (static export).
export const dynamic = "force-static";

/** Older program titles per org, fetched by the explorer only when someone searches. */
export function GET() {
  return Response.json(getSearchIndex());
}
