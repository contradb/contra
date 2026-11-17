import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageContent } from "@/components/page-content";
import { requireAdmin } from "@/lib/access";
import { publishOf } from "@/lib/choreographers";
import { ChoreographerForm } from "../../choreographer-form";
import { loadChoreographer } from "../../queries";

export const metadata: Metadata = { title: "Choreographer" };

export default async function EditChoreographerPage({ params }: PageProps<"/choreographers/[id]/edit">) {
  const { id } = await params;
  await requireAdmin(`/choreographers/${id}/edit`);
  const choreographer = await loadChoreographer(id);
  if (!choreographer) notFound();
  return (
    <PageContent name="choreographers-edit">
      <h1>Choreographer {choreographer.name}</h1>
      <ChoreographerForm
        choreographer={{
          id: choreographer.id,
          name: choreographer.name,
          publish: publishOf(choreographer),
          website: choreographer.website,
        }}
      />
    </PageContent>
  );
}
