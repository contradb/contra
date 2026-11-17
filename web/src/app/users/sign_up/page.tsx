import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PageContent } from "@/components/page-content";
import { getCurrentUser } from "@/lib/session";
import { SignUpForm } from "./sign-up-form";

export const metadata: Metadata = { title: "Registrations" };

export default async function SignUpPage() {
  if (await getCurrentUser()) redirect("/");
  return (
    <PageContent name="registrations-new">
      <div className="container">
        <div className="row">
          <h1 className="col-sm-6 col-sm-offset-2">Sign Up</h1>
        </div>

        <SignUpForm />

        <div className="row" style={{ marginTop: "2em" }}>
          <div className="col-sm-2" />
          <div className="col-sm-6">
            <h2>User Agreement</h2>
            <p>
              The purpose of ContraDB is to build a free, shared, high-quality, machine-readable database of
              contra dances, so that humans can dance and have fun. Having said that, bad things can happen on
              the internet - you assume the risk that your uploaded data could be lost, modified, or stolen.{" "}
            </p>

            <p>
              Your email address will be used to send password reset links and email you asked for above. It
              will not be intentionally given to third parties, nor will we spam you with advertisements.
            </p>
          </div>
        </div>
      </div>
    </PageContent>
  );
}
