import type { Metadata } from "next";
import { PageContent } from "@/components/page-content";
import { requireUser } from "@/lib/access";
import { idiomsOfUser } from "@/lib/user-dialect";
import { DialectEditor } from "./dialect-editor";

export const metadata: Metadata = { title: "Dialect" };

/** Where a user renames moves and dancers: "ladles" -> "ravens", "gyre" -> "shoulder round". */
export default async function DialectPage() {
  const user = await requireUser("/dialect");
  return (
    <PageContent name="dialects-index">
      <DialectEditor initialIdioms={await idiomsOfUser(user.id)} />
    </PageContent>
  );
}
