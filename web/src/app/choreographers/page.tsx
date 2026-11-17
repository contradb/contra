import { and, count, eq, sql } from "drizzle-orm";
import type { Metadata } from "next";
import { ConfirmButton } from "@/components/confirm-button";
import { DeleteIcon, EditIcon, NewIcon } from "@/components/icons";
import { A } from "@/components/link";
import { PageContent } from "@/components/page-content";
import { UNKNOWN_CHOREOGRAPHER_ID, choreographers, dances, db } from "@/db";
import { publishOf, titleize, websiteLabel, websiteUrl } from "@/lib/choreographers";
import { searchableBy } from "@/lib/dances";
import { getCurrentUser } from "@/lib/session";
import { deleteChoreographer } from "./actions";

export const metadata: Metadata = { title: "Choreographer" };

export default async function ChoreographersPage() {
  const viewer = await getCurrentUser();
  const admin = viewer?.admin ?? false;
  const rows = await db
    .select({ choreographer: choreographers, danceCount: count(dances.id) })
    .from(choreographers)
    .leftJoin(dances, and(eq(dances.choreographerId, choreographers.id), searchableBy(viewer)))
    .groupBy(choreographers.id)
    .orderBy(sql`lower(${choreographers.name})`);

  return (
    <PageContent name="choreographers-index">
      <p>{admin ? "You may modify existing choreographers." : ""}</p>

      <h1>Choreographers</h1>

      {admin && (
        <A className="btn btn-default btn-md contra-btn-midpage" href="/choreographers/new">
          <span>
            <NewIcon /> New Choreographer
          </span>
        </A>
      )}

      {/* a wide table scrolls by itself on a phone, rather than widening the page */}
      <div className="table-responsive">
        <table className="table table-striped table-bordered table-hover table-condensed contra-table-nonfluid">
          <thead>
            <tr>
              {admin && <th colSpan={2}>Actions</th>}
              <th>Name</th>
              <th>Dance Count</th>
              <th>Publish?</th>
              <th>Website</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ choreographer, danceCount }) => {
              const publish = publishOf(choreographer);
              const editable = admin && choreographer.id !== UNKNOWN_CHOREOGRAPHER_ID;
              return (
                <tr key={choreographer.id}>
                  {admin && (
                    <>
                      <td>
                        {editable && (
                          <A href={`/choreographers/${choreographer.id}/edit`}>
                            <EditIcon />
                          </A>
                        )}
                      </td>
                      <td>
                        {editable && (
                          <ConfirmButton
                            action={deleteChoreographer.bind(null, choreographer.id)}
                            confirm={`Delete Choreographer ${choreographer.name}?\n\n All their dances will become choreographed by 'unknown'.`}
                            className="btn-link-plain"
                          >
                            <DeleteIcon />
                          </ConfirmButton>
                        )}
                      </td>
                    </>
                  )}
                  <td>
                    <A href={`/choreographers/${choreographer.id}`}>{choreographer.name}</A>
                  </td>
                  <td className="text-right">{danceCount}</td>
                  <td>{publish && titleize(publish)}</td>
                  <td>
                    {choreographer.website && (
                      <a href={websiteUrl(choreographer.website)}>{websiteLabel(choreographer.website)}</a>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <br />
    </PageContent>
  );
}
