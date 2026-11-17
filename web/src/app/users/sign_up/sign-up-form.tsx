"use client";

import { useActionState } from "react";
import { FormErrors } from "@/components/form-errors";
import { SaveIcon } from "@/components/icons";
import { MIN_PASSWORD_LENGTH } from "@/lib/user-validation";
import { type FormState, signUp } from "../actions";
import { FormRow, ModerationChoice, NewsletterChoice } from "../moderation-choice";

export function SignUpForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(signUp, { errors: [] });
  const values = state.values ?? {};
  return (
    // Keyed by the attempt, so a failed attempt's answers are filled back in.
    <form action={action} className="form-horizontal" key={JSON.stringify(values)}>
      <FormErrors errors={state.errors} thing="user" />
      <FormRow label="Email">
        <input
          type="email"
          name="email"
          aria-label="Email"
          className="form-control"
          placeholder="jane@gmail.com"
          autoComplete="email"
          autoFocus
          defaultValue={values.email ?? ""}
        />
      </FormRow>
      <FormRow label="Name">
        <input
          type="text"
          name="name"
          aria-label="Name"
          className="form-control"
          placeholder="Jane Smith"
          defaultValue={values.name ?? ""}
        />
      </FormRow>
      <FormRow label="Password">
        <input
          type="password"
          name="password"
          aria-label="Password"
          className="form-control"
          placeholder={`minimum ${MIN_PASSWORD_LENGTH} characters`}
          autoComplete="new-password"
        />
      </FormRow>
      <FormRow label="Password Again">
        <input
          type="password"
          name="password_confirmation"
          aria-label="Password Again"
          className="form-control"
          autoComplete="new-password"
        />
      </FormRow>
      <FormRow label="Public Data Handling">
        <ModerationChoice selected={values.moderation ?? "collaborative"} />
      </FormRow>
      <FormRow label="Newsletter">
        <NewsletterChoice selected={values.news_email !== "false"} />
      </FormRow>
      <div className="form-group">
        <div className="col-sm-2" />
        <div className="col-sm-6">
          <button type="submit" className="btn btn-lg btn-success" disabled={pending}>
            <span>
              <SaveIcon /> Sign Up
            </span>
          </button>
        </div>
      </div>
    </form>
  );
}
