import type { Metadata } from "next";
import { ConfirmButton } from "@/components/confirm-button";
import { SaveIcon } from "@/components/icons";
import { PageContent } from "@/components/page-content";
import { MODERATIONS } from "@/db";
import { requireUser } from "@/lib/access";
import { deleteAccount, updatePreferences } from "../actions";
import { FormRow, ModerationChoice, NewsletterChoice } from "../moderation-choice";
import { IdentityForm } from "./identity-form";

export const metadata: Metadata = { title: "Registrations" };

export default async function AccountPage() {
  const user = await requireUser("/users/edit");
  return (
    <PageContent name="registrations-edit">
      <div className="container">
        <div className="row">
          <h2 className="col-sm-10 col-sm-offset-2">Notifications</h2>
        </div>

        <form action={updatePreferences} className="form-horizontal margin-bottom-30">
          <FormRow label="Public Data Handling">
            <ModerationChoice selected={MODERATIONS[user.moderation]} />
          </FormRow>
          <FormRow label="Newsletter">
            <NewsletterChoice selected={user.newsEmail} />
          </FormRow>
          <div className="form-group">
            <div className="col-sm-6 col-sm-offset-2">
              <button type="submit" className="btn btn-lg btn-success">
                <span>
                  <SaveIcon /> Update Notifications
                </span>
              </button>
            </div>
          </div>
        </form>

        <div className="row">
          <h2 className="col-sm-10 col-sm-offset-2">Identity</h2>
        </div>

        <IdentityForm email={user.email} name={user.name ?? ""} />

        <div className="row">
          <h2 className="col-sm-10 col-sm-offset-2">Delete Account</h2>
        </div>
        <div className="row">
          <div className="col-sm-6 col-sm-offset-2">
            <ConfirmButton action={deleteAccount} confirm="Really delete account?" className="btn btn-danger btn-lg">
              Delete Account
            </ConfirmButton>
          </div>
        </div>
      </div>
    </PageContent>
  );
}
