import type { Metadata } from "next";
import { PageContent } from "@/components/page-content";
import { requireAdmin } from "@/lib/access";
import { ChoreographerForm } from "../choreographer-form";

export const metadata: Metadata = { title: "Choreographer" };

export default async function NewChoreographerPage() {
  await requireAdmin("/choreographers/new");
  return (
    <PageContent name="choreographers-new">
      <h1>New Choreographer</h1>
      <ChoreographerForm />
    </PageContent>
  );
}
