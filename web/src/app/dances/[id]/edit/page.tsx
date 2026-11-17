import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { PageContent } from "@/components/page-content";
import { dances, db } from "@/db";
import { deny, requireUser } from "@/lib/access";
import { isWritable } from "@/lib/dances";
import { DanceForm } from "../../dance-form";
import { choreographerNameOf, danceFormSupport, formInitialFromDance } from "../../form-data";
import { isRecordId } from "@/lib/ids";

export async function generateMetadata({ params }: PageProps<"/dances/[id]/edit">): Promise<Metadata> {
  const { id } = await params;
  const [dance] = isRecordId(id)
    ? await db.select({ title: dances.title }).from(dances).where(eq(dances.id, Number(id))).limit(1)
    : [];
  return { title: dance ? `${dance.title} | Dance` : "Dance" };
}

export default async function EditDancePage({ params, searchParams }: PageProps<"/dances/[id]/edit">) {
  const { id } = await params;
  const path = `/dances/${id}/edit`;
  const user = await requireUser(path);
  const [dance] = isRecordId(id) ? await db.select().from(dances).where(eq(dances.id, Number(id))).limit(1) : [];
  if (!dance) notFound();
  if (!isWritable(dance, user)) deny("not-yours", path);

  const { choreographer_id: otherChoreographer } = await searchParams;
  const { dialect, formDialect, choreographerNames } = await danceFormSupport();
  const choreographerId = isRecordId(String(otherChoreographer)) ? Number(otherChoreographer) : dance.choreographerId;
  return (
    <PageContent name="dances-edit">
      <DanceForm
        danceId={dance.id}
        initial={formInitialFromDance(dance, await choreographerNameOf(choreographerId), dialect)}
        dialect={formDialect}
        choreographerNames={choreographerNames}
      />
    </PageContent>
  );
}
