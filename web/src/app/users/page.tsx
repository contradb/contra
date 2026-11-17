import { eq, sql } from "drizzle-orm";
import type { Metadata } from "next";
import { A } from "@/components/link";
import { PageContent } from "@/components/page-content";
import { db, users } from "@/db";
import { getCurrentUser } from "@/lib/session";

export const metadata: Metadata = { title: "User" };

export default async function UsersPage() {
  const viewer = await getCurrentUser();
  const rows = await db
    .select({
      id: users.id,
      name: users.name,
      // Spelled out in full: drizzle writes bare column names in a query on
      // one table, and a bare "id" in here would mean the subquery's own.
      danceCount: sql<number>`(select count(*) from dances where dances.user_id = users.id)`.mapWith(Number),
      programCount: sql<number>`(select count(*) from programs where programs.user_id = users.id)`.mapWith(Number),
    })
    .from(users)
    .orderBy(sql`lower(${users.name})`);

  // Admins get a link that starts a newsletter to everyone who wants one.
  let newsletter: string | null = null;
  if (viewer?.admin) {
    const subscribers = await db.select({ email: users.email }).from(users).where(eq(users.newsEmail, true)).orderBy(sql`lower(${users.name})`);
    newsletter = `mailto:${viewer.email}?bcc=${subscribers.map((s) => s.email).join(",")}`;
  }

  return (
    <PageContent name="users-index">
      <h1>Users</h1>

      {newsletter && (
        <p>
          <big>
            <a href={newsletter}>write a newsletter...</a>
          </big>
        </p>
      )}

      {/* a wide table scrolls by itself on a phone, rather than widening the page */}
      <div className="table-responsive">
        <table className="table table-striped table-bordered table-hover table-condensed contra-table-nonfluid">
          <thead>
            <tr>
              <th>Email</th>
              <th>Dances</th>
              <th>Programs</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((user) => (
              <tr key={user.id}>
                <td>
                  <A href={`/users/${user.id}`}>{user.name}</A>
                </td>
                <td className="text-right">{user.danceCount}</td>
                <td className="text-right">{user.programCount}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </PageContent>
  );
}
