import type { Metadata } from "next";
import { MoveLink } from "@/components/move-link";
import { PageContent } from "@/components/page-content";
import { moveTable } from "@/lib/move-tables";
import { readableDancesWithFigures } from "@/lib/readable-dances";
import { getCurrentUser } from "@/lib/session";
import { getDialect } from "@/lib/user-dialect";
import { moveTermsAndSubstitutions } from "@/libfigure";

export const metadata: Metadata = { title: "Figure" };

/** Every move, drawn larger the more dances use it. */
export default async function FiguresPage() {
  const [viewer, dialect] = await Promise.all([getCurrentUser(), getDialect()]);
  const table = moveTable(await readableDancesWithFigures(viewer), dialect);
  return (
    <PageContent name="figures-index">
      <div className="container">
        <h1>Figures</h1>
        <div className="figures-link-cloud">
          {moveTermsAndSubstitutions(dialect).map(({ term }) => {
            const fontSize = Math.round(13 + 2.7 * Math.sqrt(table.get(term)?.length ?? 0));
            return (
              <h2 key={term} style={{ fontSize: `${fontSize}px` }}>
                <MoveLink move={term} dialect={dialect} />
              </h2>
            );
          })}
        </div>
      </div>
    </PageContent>
  );
}
