import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PageContent } from "@/components/page-content";
import { ChangePasswordForm } from "../password-forms";

// The page's address holds the reset token; don't pass it on to other sites.
export const metadata: Metadata = { title: "Passwords", referrer: "no-referrer" };

export default async function ChangePasswordPage({ searchParams }: PageProps<"/users/password/edit">) {
  const token = (await searchParams).reset_password_token;
  if (typeof token !== "string" || token === "") redirect("/users/sign_in");
  return (
    <PageContent name="passwords-edit">
      <ChangePasswordForm token={token} />
    </PageContent>
  );
}
