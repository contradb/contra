"use client";

import { useActionState } from "react";
import { FormErrors } from "@/components/form-errors";
import { SaveIcon } from "@/components/icons";
import { type FormState, updateIdentity } from "../actions";
import { FormRow } from "../moderation-choice";

export function IdentityForm({ email, name }: { email: string; name: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(updateIdentity, { errors: [] });
  const values = state.values ?? { email, name };
  return (
    <form action={action} className="form-horizontal margin-bottom-30" key={JSON.stringify(values)}>
      <FormErrors errors={state.errors} thing="user" />
      <FormRow label="Email">
        <input
          type="email"
          name="email"
          aria-label="Email"
          className="form-control"
          placeholder="jane@gmail.com"
          defaultValue={values.email}
        />
      </FormRow>
      <FormRow label="Name">
        <input
          type="text"
          name="name"
          aria-label="Name"
          className="form-control"
          placeholder="Jane Smith"
          defaultValue={values.name}
        />
      </FormRow>
      <div className="form-group">
        <div className="col-sm-2 contra-label control-label">Current Password</div>
        <div className="col-sm-6">
          <input
            type="password"
            name="current_password"
            aria-label="Current Password"
            autoComplete="current-password"
            className="form-control"
          />
        </div>
        <div className="col-sm-4 understated control-label" style={{ textAlign: "left" }}>
          * required
        </div>
      </div>
      <FormRow label="New Password">
        <input
          type="password"
          name="password"
          aria-label="New Password"
          autoComplete="new-password"
          className="form-control"
        />
      </FormRow>
      <FormRow label="Retype New Password">
        <input
          type="password"
          name="password_confirmation"
          aria-label="Retype New Password"
          autoComplete="new-password"
          className="form-control"
        />
      </FormRow>
      <div className="row actions">
        <div className="col-sm-2" />
        <div className="col-sm-6">
          <button type="submit" className="btn btn-lg btn-success" disabled={pending}>
            <span>
              <SaveIcon /> Update Identity
            </span>
          </button>
        </div>
      </div>
    </form>
  );
}
