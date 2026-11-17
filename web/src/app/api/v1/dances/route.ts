import { type NextRequest, NextResponse } from "next/server";
import { filterDances } from "@/lib/search/filter-dances";
import type { Filter } from "@/lib/search/matching-figures";
import { getCurrentUser } from "@/lib/session";
import { getDialect } from "@/lib/user-dialect";

const wholeNumber = (value: unknown, fallback: number): number => {
  const number = typeof value === "string" ? Number(value) : value;
  return typeof number === "number" && Number.isInteger(number) && number >= 0 ? number : fallback;
};

/**
 * The search behind the front page. Takes JSON:
 *   { filter: ["figure", "chain"], count: 10, offset: 0, sort_by: "titleA" }
 * all optional, and returns a page of matching dances.
 */
export async function POST(request: NextRequest) {
  let body: Record<string, unknown> = {};
  try {
    const parsed = await request.json();
    if (parsed && typeof parsed === "object") body = parsed;
  } catch {
    // an empty or unreadable body searches for everything
  }
  const [viewer, dialect] = await Promise.all([getCurrentUser(), getDialect()]);
  try {
    const results = await filterDances((body.filter as Filter) ?? ["figure", "*"], {
      dialect,
      viewer,
      count: wholeNumber(body.count, 10),
      offset: wholeNumber(body.offset, 0),
      sortBy: typeof body.sort_by === "string" ? body.sort_by : "",
    });
    return NextResponse.json(results);
  } catch (error) {
    // A filter the search can't make sense of: an unknown operator or move.
    return NextResponse.json({ error: error instanceof Error ? error.message : "bad search" }, { status: 400 });
  }
}
