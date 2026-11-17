import { asc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { ConfirmButton } from "@/components/confirm-button";
import { DanceBody } from "@/components/dance-body";
import { CopyIcon, DeleteIcon, EditIcon } from "@/components/icons";
import { A } from "@/components/link";
import { MoveLinks } from "@/components/move-link";
import { PageContent } from "@/components/page-content";
import { ValidationToggle } from "@/components/validation-toggle";
import { activities, choreographers, dances, db, programs, users } from "@/db";
import { danceAliases } from "@/lib/dance";
import { figuresOf, isReadable } from "@/lib/dances";
import { renderMarkdown, renderMarkdownInlineNoLinks } from "@/lib/markdown";
import { getCurrentUser } from "@/lib/session";
import { getDialect } from "@/lib/user-dialect";
import { deleteProgram } from "../actions";
import { isRecordId } from "@/lib/ids";

const BUTTON = "btn btn-default btn-md contra-btn-midpage";

const loadProgram = cache(async (param: string) => {
  if (!isRecordId(param)) return undefined;
  const [row] = await db
    .select({ program: programs, owner: users })
    .from(programs)
    .leftJoin(users, eq(users.id, programs.userId))
    .where(eq(programs.id, Number(param)))
    .limit(1);
  return row;
});

export async function generateMetadata({ params }: PageProps<"/programs/[id]">): Promise<Metadata> {
  const row = await loadProgram((await params).id);
  return { title: row ? `${row.program.title} | Program` : "Program" };
}

const Html = ({ html }: { html: string }) => <span dangerouslySetInnerHTML={{ __html: html }} />;

export default async function ProgramPage({ params }: PageProps<"/programs/[id]">) {
  const [row, viewer, dialect] = await Promise.all([loadProgram((await params).id), getCurrentUser(), getDialect()]);
  if (!row) notFound();
  const { program, owner } = row;

  const items = await db
    .select({ activity: activities, dance: dances, choreographer: choreographers })
    .from(activities)
    .leftJoin(dances, eq(dances.id, activities.danceId))
    .leftJoin(choreographers, eq(choreographers.id, dances.choreographerId))
    .where(eq(activities.programId, program.id))
    .orderBy(asc(activities.index));

  // Each dance says which moves it brings to the program for the first
  // time. "custom" is never remembered: every custom move is different.
  const introduced = new Set<string>();
  const breakdown = items.map(({ activity, dance, choreographer }) => {
    const readable = dance !== null && isReadable(dance, viewer);
    const newMoves: string[] = [];
    if (dance && readable) {
      for (const move of danceAliases(figuresOf(dance))) {
        if (move && !introduced.has(move)) {
          introduced.add(move);
          newMoves.push(move);
        }
      }
      introduced.delete("custom");
    }
    const text = activity.text?.trim() ? activity.text : null;
    return { dance, choreographer, text, readable, newMoves };
  });

  const mine = viewer?.id === program.userId;
  const anchor = (index: number) => `activity-${index + 1}`;

  return (
    <PageContent name="programs-show">
      <div className="container">
        <h1>{program.title}</h1>
        <p>
          user:{" "}
          <strong>
            <A href={`/users/${program.userId}`}>{owner?.name}</A>
          </strong>
        </p>
        <div className="row">
          <div className="col-sm-8 col-print-12">
            <div className="activity-toc">
              <h2>Table of Contents</h2>
              <ol>
                {breakdown.map(({ dance, choreographer, text }, index) => (
                  <li key={index}>
                    {dance && (
                      <a href={`#${anchor(index)}`}>
                        <span className="activity-toc-dance-title">{dance.title}</span> by {choreographer?.name}
                      </a>
                    )}{" "}
                    {text && (
                      <a href={`#${anchor(index)}`}>
                        <Html html={renderMarkdownInlineNoLinks(text)} />
                      </a>
                    )}
                  </li>
                ))}
              </ol>
            </div>
          </div>
          <div className="col-sm-4">
            <div className="visible-xs-block">
              <br />
              <br />
            </div>
            <div className="panel panel-default hidden-print">
              <div className="panel-heading">
                <h2 className="panel-title">Database</h2>
              </div>
              <div className="panel-body">
                <div className="btn-group">
                  <A className={BUTTON} href={`/programs/new?copy_program_id=${program.id}`}>
                    <span>
                      <CopyIcon /> Copy
                    </span>
                  </A>
                  {mine && (
                    <>
                      <A className={BUTTON} href={`/programs/${program.id}/edit`}>
                        <span>
                          <EditIcon /> Edit
                        </span>
                      </A>
                      <ConfirmButton
                        action={deleteProgram.bind(null, program.id, `/users/${program.userId}`)}
                        confirm={`Delete '${program.title}?'`}
                        className={BUTTON}
                      >
                        <span>
                          <DeleteIcon /> Delete
                        </span>
                      </ConfirmButton>
                    </>
                  )}
                </div>
              </div>
              <div className="panel-heading panel-heading-mid-panel-hack">
                <h3 className="panel-title">Validation</h3>
              </div>
              <div className="panel-body">
                <ValidationToggle initiallyOn={false} />
              </div>
            </div>
          </div>
        </div>

        {breakdown.map(({ dance, choreographer, text, readable, newMoves }, index) => (
          <div key={index} id={anchor(index)} className="activity-breakdown">
            {dance ? (
              <h2 className="activity-breakdown-dance-title">
                <A href={`/dances/${dance.id}`}>{dance.title}</A>
              </h2>
            ) : text ? (
              <h2 className="activity-breakdown-text" dangerouslySetInnerHTML={{ __html: renderMarkdown(text) }} />
            ) : (
              <h2 className="activity-breakdown-empty-activity">~ ~ ~</h2>
            )}
            {dance && (
              <p>
                by:{" "}
                <b>
                  <A href={`/choreographers/${dance.choreographerId}`}>{choreographer?.name}</A>
                </b>
              </p>
            )}
            {dance && text && (
              <div className="activity-breakdown-text" dangerouslySetInnerHTML={{ __html: renderMarkdown(text) }} />
            )}
            {newMoves.length > 0 && (
              <p>
                introduces moves: <MoveLinks moves={newMoves} dialect={dialect} />
              </p>
            )}
            {dance && readable && (
              <div className="dance-body-in-program">
                <DanceBody dance={dance} dialect={dialect} />
              </div>
            )}
            {dance && !readable && <div className="warn-private-dance">This dance is not published.</div>}
          </div>
        ))}
      </div>
    </PageContent>
  );
}
