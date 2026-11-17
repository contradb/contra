import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Glyphicon } from "@/components/icons";
import { A } from "@/components/link";
import { MoveLink, MoveLinks } from "@/components/move-link";
import { PageContent } from "@/components/page-content";
import { Tabs } from "@/components/tabs";
import { danceAliases } from "@/lib/dance";
import {
  type DanceWithFigures,
  type MoveTable,
  coappearingTable,
  followingTable,
  moveTable,
  precedingTable,
} from "@/lib/move-tables";
import { deslugifyMove, slugifyMove } from "@/lib/moves";
import { readableDancesWithFigures } from "@/lib/readable-dances";
import { getCurrentUser } from "@/lib/session";
import { titleize, truncateAtSpace, unescapeHtml } from "@/lib/text";
import { getDialect } from "@/lib/user-dialect";
import {
  type Dialect,
  aliases,
  deAliasMove,
  figureToSafeText,
  formalParameters,
  moveSubstitution,
  moveTermsAndSubstitutions,
  relatedMoves,
} from "@/libfigure";

const byTitle = (a: DanceWithFigures, b: DanceWithFigures) =>
  a.title < b.title ? -1 : a.title > b.title ? 1 : a.id - b.id;

/** The move's name as a heading. Names with capitals of their own are left alone. */
const headingFor = (move: string, dialect: Dialect) => {
  const name = moveSubstitution(move, dialect);
  return /[A-Z]/.test(name) ? name : titleize(name);
};

export async function generateMetadata({ params }: PageProps<"/figures/[slug]">): Promise<Metadata> {
  const move = deslugifyMove((await params).slug);
  return { title: move ? `${headingFor(move, await getDialect())} | Figure` : "Figure" };
}

function DanceLinks({ dances }: { dances: DanceWithFigures[] }) {
  return (
    <ul>
      {dances.map((dance) => (
        <li key={dance.id}>
          <A href={`/dances/${dance.id}`}>{dance.title}</A>
        </li>
      ))}
    </ul>
  );
}

function MoveTableList({ table, dialect }: { table: MoveTable<DanceWithFigures>; dialect: Dialect }) {
  if (table.size === 0) return <p>This list is empty because this figure is not in any dances.</p>;
  return [...table].map(([move, dances]) => (
    <div key={move}>
      <h3>
        <MoveLink move={move} dialect={dialect} />
      </h3>
      <DanceLinks dances={[...dances].sort(byTitle)} />
    </div>
  ));
}

export default async function FigurePage({ params }: PageProps<"/figures/[slug]">) {
  const move = deslugifyMove((await params).slug);
  if (!move) notFound();
  const [viewer, dialect] = await Promise.all([getCurrentUser(), getDialect()]);
  const heading = headingFor(move, dialect);

  const allDances = await readableDancesWithFigures(viewer);
  const dancesWith = [...(moveTable(allDances, dialect).get(move) ?? [])].sort(byTitle);
  const withIds = new Set(dancesWith.map((dance) => dance.id));
  const dancesWithout = allDances.filter((dance) => !withIds.has(dance.id)).sort(byTitle);

  const terms = moveTermsAndSubstitutions(dialect).map(({ term }) => term);
  const position = terms.indexOf(move);
  const previousMove = terms[(position - 1 + terms.length) % terms.length];
  const nextMove = terms[(position + 1) % terms.length];

  const related = relatedMoves(move);
  const otherNames = aliases(move);
  const canonical = deAliasMove(move);

  const usage = (
    <div className="row">
      <div className="col-xs-12">
        <h2>Usage</h2>
        <h3>jargon</h3>
        <p>
          {related.length > 0 && (
            <>
              related figures: <MoveLinks moves={related} dialect={dialect} />
              <br />
            </>
          )}
          {otherNames.length > 0 && (
            <>
              has aliases: <MoveLinks moves={otherNames} dialect={dialect} />
              <br />
            </>
          )}
          {move !== canonical && (
            <>
              aliases some types of <MoveLink move={canonical} dialect={dialect} />
              <br />
            </>
          )}
          formal parameters: {formalParameters(move).map((parameter) => parameter.name).join(", ")}
        </p>

        <h3>examples</h3>

        {dancesWith.length === 0 ? (
          <p>There are no examples because this figure is not in any dances.</p>
        ) : (
          <table className="table table-bordered table-condensed contra-table-nonfluid" id="with-examples">
            <thead>
              <tr>
                <th>Dance</th>
                <th>Figure</th>
              </tr>
            </thead>
            <tbody>
              {dancesWith.flatMap((dance, danceIndex) => {
                const names = danceAliases(dance.figures);
                const examples = dance.figures.filter((_, index) => names[index] === move);
                // Not table-striped: the stripes follow dances, which span several rows.
                return examples.map((figure, index) => (
                  <tr key={`${dance.id}-${index}`} className={danceIndex % 2 === 1 ? "figure-table-striping" : undefined}>
                    {index === 0 && (
                      <td rowSpan={examples.length > 1 ? examples.length : undefined}>
                        <A href={`/dances/${dance.id}`}>{dance.title}</A>
                      </td>
                    )}
                    <td>
                      <div className="show-figure">
                        {unescapeHtml(truncateAtSpace(figureToSafeText(figure, dialect), 70))}
                      </div>
                    </td>
                  </tr>
                ));
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );

  const without = (
    <>
      <h2>Dances without {heading}</h2>
      {dancesWithout.length === 0 ? (
        <p>This list is empty because this figure is in every dance.</p>
      ) : (
        dancesWith.length === 0 && <p>This is all the dances because this figure isn&apos;t in any dances.</p>
      )}
      <DanceLinks dances={dancesWithout} />
    </>
  );

  const withMove = (
    <div className="row">
      <div className="col-sm-12">
        <h2>Moves Sharing a Dance with {heading}</h2>
        <MoveTableList table={coappearingTable(allDances, move, dialect)} dialect={dialect} />
      </div>
    </div>
  );

  const beside = (
    <div className="row">
      <div className="col-sm-6 col-md-4 col-lg-3" id="moves-preceding">
        <h2>Moves Preceding {heading}</h2>
        <MoveTableList table={precedingTable(allDances, move, dialect)} dialect={dialect} />
      </div>
      <div className="col-sm-6 col-md-4 col-lg-3" id="moves-following">
        <h2>Moves Following {heading}</h2>
        <MoveTableList table={followingTable(allDances, move, dialect)} dialect={dialect} />
      </div>
    </div>
  );

  return (
    <PageContent name="figures-show">
      <div className="container">
        <A href={`/figures/${slugifyMove(previousMove)}`}>
          <Glyphicon name="arrow-left" label="previous" />
        </A>{" "}
        &nbsp;{" "}
        <A href="/figures">
          <Glyphicon name="arrow-up" label="all figures" />
        </A>{" "}
        &nbsp;{" "}
        <A href={`/figures/${slugifyMove(nextMove)}`}>
          <Glyphicon name="arrow-right" label="next" />
        </A>
        <h1>{heading}</h1>
        <Tabs
          paneClassName="figure-nobullets"
          tabs={[
            { id: "usage", label: "Usage", content: usage },
            { id: "without", label: "Without", content: without },
            { id: "with-figure", label: "With Move", content: withMove },
            { id: "beside-figure", label: "Beside Move", content: beside },
          ]}
        />
      </div>
    </PageContent>
  );
}
