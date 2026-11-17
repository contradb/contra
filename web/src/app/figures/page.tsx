import type { Metadata } from "next";
import { Fragment } from "react";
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
            // The space after each lets the cloud wrap; without it every
            // move would be one unbreakable word. And on a phone, even the
            // biggest word has to fit across the screen.
            return (
              <Fragment key={term}>
                <h2 style={{ fontSize: `min(${fontSize}px, 18vw)` }}>
                  <MoveLink move={term} dialect={dialect} />
                </h2>{" "}
              </Fragment>
            );
          })}
        </div>
      </div>
    </PageContent>
  );
}
