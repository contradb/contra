import { and, eq, sql } from "drizzle-orm";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { DanceTable } from "@/components/dance-table";
import { NewIcon } from "@/components/icons";
import { A } from "@/components/link";
import { PageContent } from "@/components/page-content";
import { ProgramTable } from "@/components/program-table";
import { DANCE_PUBLISH, type DancePublish, dances, db, programs, users } from "@/db";
import { danceTableRows } from "@/lib/dance-rows";
import { searchableBy } from "@/lib/dances";
import { getCurrentUser } from "@/lib/session";
import { isRecordId } from "@/lib/ids";

const BUTTON = "btn btn-default btn-md contra-btn-midpage";

const loadUser = cache(async (param: string) => {
  if (!isRecordId(param)) return undefined;
  const [user] = await db.select().from(users).where(eq(users.id, Number(param))).limit(1);
  return user;
});

export async function generateMetadata({ params }: PageProps<"/users/[id]">): Promise<Metadata> {
  const user = await loadUser((await params).id);
  return { title: user ? `${user.name} | User` : "User" };
}

export default async function UserPage({ params }: PageProps<"/users/[id]">) {
  const [user, viewer] = await Promise.all([loadUser((await params).id), getCurrentUser()]);
  if (!user) notFound();
  const mine = viewer?.id === user.id;
  const path = `/users/${user.id}`;

  const dancesPublished = (publish: DancePublish) =>
    danceTableRows(
      and(
        eq(dances.userId, user.id),
        eq(dances.publish, DANCE_PUBLISH.indexOf(publish)),
        searchableBy(viewer, { sketchbook: publish === "sketchbook" }),
      ),
    );
  const [publicDances, sketchbookDances, privateDances, programRows] = await Promise.all([
    dancesPublished("all"),
    dancesPublished("sketchbook"),
    dancesPublished("off"),
    db
      .select({ id: programs.id, title: programs.title, userId: programs.userId, userName: users.name })
      .from(programs)
      .leftJoin(users, eq(users.id, programs.userId))
      .where(eq(programs.userId, user.id))
      .orderBy(sql`lower(${programs.title})`),
  ]);

  return (
    <PageContent name="users-show">
      <h1>{user.name}</h1>

      {user.admin && <h2>Administrator</h2>}

      <h2>Dances</h2>
      {mine && (
        <A className={BUTTON} href="/dances/new">
          <span>
            <NewIcon /> New Dance
          </span>
        </A>
      )}

      <div className="public-dances">
        <DanceTable dances={publicDances} viewer={viewer} returnTo={path} showUser={false} />
      </div>

      {sketchbookDances.length > 0 && (
        <div className="sketchbook-dances">
          <h3>Sketchbook</h3>
          <p>
            This is for dances that aren&apos;t ready to call. They&apos;re not discoverable from the main dance
            search page.
          </p>
          <DanceTable dances={sketchbookDances} viewer={viewer} returnTo={path} showUser={false} />
        </div>
      )}

      {privateDances.length > 0 && (
        <div className="private-dances">
          <h3>Private Dances</h3>
          <p>Dances only you can see.</p>
          <DanceTable dances={privateDances} viewer={viewer} returnTo={path} showUser={false} />
        </div>
      )}

      <h2>Programs</h2>
      {mine && (
        <A className={BUTTON} href="/programs/new">
          <span>
            <NewIcon /> New Program
          </span>
        </A>
      )}

      <ProgramTable programs={programRows} viewer={viewer} returnTo={path} showUser={false} />
    </PageContent>
  );
}
