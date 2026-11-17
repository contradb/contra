import type { Metadata } from "next";
import { PageContent } from "@/components/page-content";
import { ForgotPasswordForm } from "../password-forms";

export const metadata: Metadata = { title: "Passwords" };

export default function ForgotPasswordPage() {
  return (
    <PageContent name="passwords-new">
      <ForgotPasswordForm />
    </PageContent>
  );
}
