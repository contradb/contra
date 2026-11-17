import { eq } from "drizzle-orm";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageContent } from "@/components/page-content";
import { db, programs } from "@/db";
import { requireUser } from "@/lib/access";
import { ProgramForm } from "../program-form";
import { activitiesOfProgram, danceChoicesForProgramEditor } from "../form-data";
import { isRecordId } from "@/lib/ids";

export const metadata: Metadata = { title: "Program" };

/** A new program: three blank rows, or a copy of an existing one (?copy_program_id=). */
export default async function NewProgramPage({ searchParams }: PageProps<"/programs/new">) {
  const { copy_program_id: copyParam } = await searchParams;
  await requireUser("/programs/new");

  let title = "";
  let activities = Array.from({ length: 3 }, () => ({ text: "", danceId: null as number | null }));
  if (copyParam !== undefined) {
    const copyId = isRecordId(String(copyParam)) ? Number(copyParam) : null;
    const [original] = copyId === null ? [] : await db.select().from(programs).where(eq(programs.id, copyId)).limit(1);
    if (!original) notFound();
    title = `${original.title} copy`;
    activities = await activitiesOfProgram(original.id);
  }

  return (
    <PageContent name="programs-new">
      <ProgramForm programId={null} title={title} activities={activities} choices={await danceChoicesForProgramEditor()} />
    </PageContent>
  );
}
