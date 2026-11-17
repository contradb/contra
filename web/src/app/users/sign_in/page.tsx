import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PageContent } from "@/components/page-content";
import { getCurrentUser } from "@/lib/session";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sessions" };

export default async function LoginPage() {
  if (await getCurrentUser()) redirect("/");
  return (
    <PageContent name="sessions-new">
      <LoginForm />
    </PageContent>
  );
}
