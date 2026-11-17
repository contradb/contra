import { and, count, eq } from "drizzle-orm";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { ConfirmButton } from "@/components/confirm-button";
import { DanceBody } from "@/components/dance-body";
import { DanceTag } from "@/components/dance-tag";
import { CopyIcon, DeleteIcon, EditIcon } from "@/components/icons";
import { A } from "@/components/link";
import { MailTo } from "@/components/mail-to";
import { PageContent } from "@/components/page-content";
import { ValidationToggle } from "@/components/validation-toggle";
import { MODERATIONS, choreographers, dances, db, duts, tags, users } from "@/db";
import { deny } from "@/lib/access";
import { dataMaven } from "@/lib/contacts";
import { isReadable, isSearchable, isWritable, publishOf, publishString } from "@/lib/dances";
import { getCurrentUser } from "@/lib/session";
import { siteUrl } from "@/lib/site";
import { tagDocumentation } from "@/lib/tags";
import { getDialect } from "@/lib/user-dialect";
import { lingoLineWords, stringInDialect } from "@/libfigure";
import { deleteDance } from "../actions";
import { isRecordId } from "@/lib/ids";

const BUTTON = "btn btn-default btn-md contra-btn-midpage";

const loadDance = cache(async (id: number) => {
  if (!Number.isInteger(id)) return undefined;
  const [row] = await db
    .select({ dance: dances, choreographer: choreographers, user: users })
    .from(dances)
    .leftJoin(choreographers, eq(choreographers.id, dances.choreographerId))
    .leftJoin(users, eq(users.id, dances.userId))
    .where(eq(dances.id, id))
    .limit(1);
  return row;
});

const idOf = (param: string) => (isRecordId(param) ? Number(param) : NaN);

export async function generateMetadata({ params }: PageProps<"/dances/[id]">): Promise<Metadata> {
  const row = await loadDance(idOf((await params).id));
  const viewer = await getCurrentUser();
  if (!row || !isReadable(row.dance, viewer)) return { title: "Dance" };
  return {
    title: `${row.dance.title} | Dance`,
    // Sketchbook dances are reachable by link, but aren't for search engines.
    robots: isSearchable(row.dance, null) ? undefined : { index: false },
  };
}

function moderationPolicy(owner: typeof users.$inferSelect) {
  const email = <MailTo email={owner.email} />;
  switch (MODERATIONS[owner.moderation]) {
    case "collaborative":
      return <>Collaborative - moderators may edit or unpublish the dance, emailing {email} the original text</>;
    case "owner":
      return <>Owner - email {email}, then if they don&apos;t repsond within 2 weeks unpublish the dance</>;
    case "hermit":
      return <>Hermit - unpublish the dance, don&apos;t contact them</>;
    default:
      return <>Unknown - {email} has not specified their modification preference</>;
  }
}

export default async function DancePage({ params }: PageProps<"/dances/[id]">) {
  const id = idOf((await params).id);
  const [row, viewer, dialect] = await Promise.all([loadDance(id), getCurrentUser(), getDialect()]);
  if (!row) notFound();
  const { dance, choreographer, user: owner } = row;
  const path = `/dances/${dance.id}`;
  if (!isReadable(dance, viewer)) deny("dance-private", path);

  const allTags = await db.select().from(tags).orderBy(tags.id);
  const tagRows = await Promise.all(
    allTags.map(async (tag) => {
      const onThisDance = and(eq(duts.danceId, dance.id), eq(duts.tagId, tag.id));
      const [[{ total }], mine] = await Promise.all([
        db.select({ total: count() }).from(duts).where(onThisDance),
        viewer
          ? db.select({ id: duts.id }).from(duts).where(and(onThisDance, eq(duts.userId, viewer.id))).limit(1)
          : [],
      ]);
      const on = mine.length > 0;
      return { tag, on, otherCount: total - (on ? 1 : 0) };
    }),
  );

  const writable = isWritable(dance, viewer);
  const maven = dataMaven();
  const problemBody =
    `Dear ${maven.name}, I see a problem with '${dance.title}' (${siteUrl()}${path}) ` +
    `transcribed by ${owner?.name}. The problem is `;

  return (
    <PageContent name="dances-show">
      <div className="container">
        <div className="row">
          <div className="col-xs-12">
            <h1 className="dance-show-title">{dance.title}</h1>
          </div>
        </div>
        <div className="row">
          <div className="col-sm-8 col-print-12">
            {dance.hook.trim() !== "" && (
              <p className="dance-show-hook">
                hook:{" "}
                <span
                  dangerouslySetInnerHTML={{
                    __html: lingoLineWords(stringInDialect(dance.hook, dialect), dialect).toHtml(),
                  }}
                />
              </p>
            )}
            <p className="dance-show-choreographer">
              by:{" "}
              <strong>
                <A href={`/choreographers/${dance.choreographerId}`}>{choreographer?.name}</A>
              </strong>
            </p>
            <DanceBody dance={dance} dialect={dialect} />
          </div>
          <div className="col-sm-4 hidden-print">
            <div className="panel panel-default">
              <div className="panel-heading">
                <h2 className="panel-title">Database</h2>
              </div>
              <div className="panel-body">
                <p className="dance-show-user">
                  user: <A href={`/users/${dance.userId}`}>{owner?.name}</A>
                </p>
                <p className="dance-show-publish">{publishString(publishOf(dance))}</p>
                <div className="btn-group">
                  <A className={BUTTON} href={`/dances/new?copy_dance_id=${dance.id}`}>
                    <span>
                      <CopyIcon /> Copy
                    </span>
                  </A>
                  {writable && (
                    <>
                      <A className={BUTTON} href={`${path}/edit`}>
                        <span>
                          <EditIcon /> Edit
                        </span>
                      </A>
                      <ConfirmButton
                        action={deleteDance.bind(null, dance.id, `/users/${dance.userId}`)}
                        confirm={`Delete '${dance.title}?'`}
                        className={BUTTON}
                      >
                        <span>
                          <DeleteIcon /> Delete
                        </span>
                      </ConfirmButton>
                    </>
                  )}
                </div>
                {viewer?.admin && owner && (
                  <p className="dance-show-moderation">Moderation: {moderationPolicy(owner)}</p>
                )}
              </div>
              <div className="panel-heading panel-heading-mid-panel-hack">
                <h3 className="panel-title">Feedback</h3>
              </div>
              <div className="panel-body">
                {tagRows.map(({ tag, on, otherCount }) => (
                  <DanceTag
                    key={tag.id}
                    danceId={dance.id}
                    tag={{ id: tag.id, name: tag.name, glyphicon: tag.glyphicon, bootstrapColor: tag.bootstrapColor }}
                    otherCount={otherCount}
                    initiallyOn={on}
                    onSentence={tagDocumentation(tag, { me: true, otherCount })}
                    offSentence={tagDocumentation(tag, { me: false, otherCount })}
                    loginHref={viewer ? null : `/denied?reason=tag&from=${encodeURIComponent(path)}`}
                  />
                ))}
                {publishOf(dance) === "all" && dance.userId !== viewer?.id && (
                  <>
                    <hr className="panel-hr-contra" />
                    please report problems to{" "}
                    <MailTo email={maven.email} subject="contradb dance problem" body={problemBody} />.
                  </>
                )}
              </div>
              <div className="panel-heading panel-heading-mid-panel-hack">
                <h3 className="panel-title">Validation</h3>
              </div>
              <div className="panel-body">
                <ValidationToggle initiallyOn={viewer?.admin ?? false} />
              </div>
            </div>
          </div>
        </div>
      </div>
      <br />
      <br />
      <br />
    </PageContent>
  );
}
