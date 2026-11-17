import { and, eq } from "drizzle-orm";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DanceTable } from "@/components/dance-table";
import { EditIcon, NewIcon } from "@/components/icons";
import { A } from "@/components/link";
import { PageContent } from "@/components/page-content";
import { dances } from "@/db";
import { publishOf, titleize, websiteLabel, websiteUrl } from "@/lib/choreographers";
import { danceTableRows } from "@/lib/dance-rows";
import { searchableBy } from "@/lib/dances";
import { getCurrentUser } from "@/lib/session";
import { loadChoreographer } from "../queries";

const BUTTON = "btn btn-default btn-md contra-btn-midpage";

export async function generateMetadata({ params }: PageProps<"/choreographers/[id]">): Promise<Metadata> {
  const choreographer = await loadChoreographer((await params).id);
  return { title: choreographer ? `${choreographer.name} | Choreographer` : "Choreographer" };
}

export default async function ChoreographerPage({ params }: PageProps<"/choreographers/[id]">) {
  const [choreographer, viewer] = await Promise.all([loadChoreographer((await params).id), getCurrentUser()]);
  if (!choreographer) notFound();
  const publish = publishOf(choreographer);
  const rows = await danceTableRows(and(eq(dances.choreographerId, choreographer.id), searchableBy(viewer)));

  return (
    <PageContent name="choreographers-show">
      <h1>{choreographer.name}</h1>

      <div>
        <span>Permission to publish dances: </span>
        <strong>
          {publish ? (
            <a href="https://github.com/contradb/contra/wiki/Caller-Consent" target="_blank">
              {titleize(publish)}
            </a>
          ) : (
            "Unknown"
          )}
        </strong>
      </div>

      {choreographer.website && (
        <div>
          <span>Website: </span>
          <strong>
            <a href={websiteUrl(choreographer.website)} target="_blank">
              {websiteLabel(choreographer.website)}
            </a>
          </strong>
        </div>
      )}
      <p />

      {viewer?.admin && (
        <>
          <A className={BUTTON} href={`/choreographers/${choreographer.id}/edit`}>
            <span>
              <EditIcon /> Edit Choreographer
            </span>
          </A>{" "}
        </>
      )}

      <A className={BUTTON} href={`/dances/new?choreographer_id=${choreographer.id}`}>
        <span>
          <NewIcon /> New Dance
        </span>
      </A>

      <DanceTable
        dances={rows}
        viewer={viewer}
        returnTo={`/choreographers/${choreographer.id}`}
        showChoreographer={false}
      />
    </PageContent>
  );
}
