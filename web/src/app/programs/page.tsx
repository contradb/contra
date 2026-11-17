import { eq, sql } from "drizzle-orm";
import type { Metadata } from "next";
import { NewIcon } from "@/components/icons";
import { A } from "@/components/link";
import { PageContent } from "@/components/page-content";
import { ProgramTable } from "@/components/program-table";
import { db, programs, users } from "@/db";
import { getCurrentUser } from "@/lib/session";

export const metadata: Metadata = { title: "Program" };

export default async function ProgramsPage() {
  const viewer = await getCurrentUser();
  const rows = await db
    .select({ id: programs.id, title: programs.title, userId: programs.userId, userName: users.name })
    .from(programs)
    .leftJoin(users, eq(users.id, programs.userId))
    .orderBy(sql`lower(${programs.title})`);

  return (
    <PageContent name="programs-index">
      <h1>Programs</h1>

      <A className="btn btn-default btn-md contra-btn-midpage" href="/programs/new">
        <span>
          <NewIcon /> New Program
        </span>
      </A>

      <ProgramTable programs={rows} viewer={viewer} returnTo="/programs" />
    </PageContent>
  );
}
