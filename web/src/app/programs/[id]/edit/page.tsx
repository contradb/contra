import { eq } from "drizzle-orm";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageContent } from "@/components/page-content";
import { db, programs } from "@/db";
import { deny, requireUser } from "@/lib/access";
import { ProgramForm } from "../../program-form";
import { activitiesOfProgram, danceChoicesForProgramEditor } from "../../form-data";
import { isRecordId } from "@/lib/ids";

const loadProgram = async (id: string) =>
  isRecordId(id) ? (await db.select().from(programs).where(eq(programs.id, Number(id))).limit(1))[0] : undefined;

export async function generateMetadata({ params }: PageProps<"/programs/[id]/edit">): Promise<Metadata> {
  const program = await loadProgram((await params).id);
  return { title: program ? `${program.title} | Program` : "Program" };
}

export default async function EditProgramPage({ params }: PageProps<"/programs/[id]/edit">) {
  const { id } = await params;
  const path = `/programs/${id}/edit`;
  const user = await requireUser(path);
  const program = await loadProgram(id);
  if (!program) notFound();
  if (program.userId !== user.id) deny("not-yours", path);

  const [activities, choices] = await Promise.all([activitiesOfProgram(program.id), danceChoicesForProgramEditor()]);
  return (
    <PageContent name="programs-edit">
      <ProgramForm programId={program.id} title={program.title} activities={activities} choices={choices} />
    </PageContent>
  );
}
