import { PageContent } from "@/components/page-content";
import { db, tags } from "@/db";
import { getDialect } from "@/lib/user-dialect";
import { SearchApp } from "./search-app";

/** The dance search, which is also the site's front page. */
export async function SearchPage() {
  const [dialect, tagRows] = await Promise.all([getDialect(), db.select({ name: tags.name }).from(tags)]);
  return (
    <PageContent name="welcome-search">
      <div id="root">
        <SearchApp dialect={dialect} tags={tagRows.map((tag) => tag.name)} />
      </div>
    </PageContent>
  );
}
