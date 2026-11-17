import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { PageContent } from "@/components/page-content";
import { dances, db } from "@/db";
import { deny, requireUser } from "@/lib/access";
import { isReadable } from "@/lib/dances";
import { DanceForm, type DanceFormInitial } from "../dance-form";
import { choreographerNameOf, danceFormSupport, formInitialFromDance } from "../form-data";
import { isRecordId } from "@/lib/ids";

const asId = (param: string | string[] | undefined) => (isRecordId(String(param)) ? Number(param) : null);

// The title the Rails app gave this page: the dance's, which for a new dance
// is "New Dance", or "<original> variation" for a copy.
export async function generateMetadata({ searchParams }: PageProps<"/dances/new">): Promise<Metadata> {
  const copyId = asId((await searchParams).copy_dance_id);
  if (copyId === null) return { title: "New Dance | Dance" };
  const [original] = await db.select({ title: dances.title }).from(dances).where(eq(dances.id, copyId)).limit(1);
  return { title: original ? `${original.title} variation | Dance` : "Dance" };
}


/** A new dance, blank or as a variation on an existing one (?copy_dance_id=). */
export default async function NewDancePage({ searchParams }: PageProps<"/dances/new">) {
  const query = await searchParams;
  const user = await requireUser("/dances/new");
  const { dialect, formDialect, choreographerNames } = await danceFormSupport();

  const copyId = asId(query.copy_dance_id);
  let initial: DanceFormInitial;
  let copiedTitle: string | undefined;
  let choreographerId = asId(query.choreographer_id);
  if (query.copy_dance_id !== undefined) {
    const [original] = copyId === null ? [] : await db.select().from(dances).where(eq(dances.id, copyId)).limit(1);
    if (!original) notFound();
    // Copying shows the original's text, so only copy what the user may read.
    if (!isReadable(original, user)) deny("dance-private", "/dances/new");
    copiedTitle = original.title;
    choreographerId ??= original.choreographerId;
    initial = formInitialFromDance(
      { ...original, title: `${original.title} variation` },
      await choreographerNameOf(choreographerId),
      dialect,
    );
  } else {
    initial = {
      title: "New Dance",
      choreographerName: await choreographerNameOf(choreographerId),
      startType: "",
      preamble: "",
      figures: [],
      notes: "",
      hook: "",
      publish: "all",
    };
  }

  return (
    <PageContent name="dances-new">
      <DanceForm
        danceId={null}
        initial={initial}
        dialect={formDialect}
        choreographerNames={choreographerNames}
        copiedTitle={copiedTitle}
      />
    </PageContent>
  );
}
