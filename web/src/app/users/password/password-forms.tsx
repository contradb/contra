"use client";

import { useActionState } from "react";
import { FormErrors } from "@/components/form-errors";
import { A } from "@/components/link";
import { MIN_PASSWORD_LENGTH } from "@/lib/user-validation";
import { type FormState, requestPasswordReset, resetPassword } from "../actions";

const Links = () => (
  <>
    <A href="/users/sign_in" className="btn btn-default btn-med">
      Login
    </A>
    <br />
    <A href="/users/sign_up" className="btn btn-default btn-med">
      Sign Up
    </A>
    <br />
  </>
);

export function ForgotPasswordForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(requestPasswordReset, { errors: [] });
  return (
    <>
      <h2>Forgot your password?</h2>
      <form action={action}>
        <FormErrors errors={state.errors} thing="user" />
        <div className="field">
          <label htmlFor="user_email">Email</label>
          <br />
          <input
            type="email"
            name="email"
            id="user_email"
            autoComplete="email"
            autoFocus
            defaultValue={state.values?.email ?? ""}
          />
        </div>
        <div className="actions">
          <input type="submit" value="Send me reset password instructions" disabled={pending} />
        </div>
      </form>
      <Links />
    </>
  );
}

export function ChangePasswordForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(resetPassword, { errors: [] });
  return (
    <>
      <h2>Change your password</h2>
      <form action={action}>
        <FormErrors errors={state.errors} thing="user" />
        <input type="hidden" name="reset_password_token" value={token} />
        <div className="field">
          <label htmlFor="user_password">New password</label>
          <br />
          <em>({MIN_PASSWORD_LENGTH} characters minimum)</em>
          <br />
          <input type="password" name="password" id="user_password" autoComplete="new-password" autoFocus />
        </div>
        <div className="field">
          <label htmlFor="user_password_confirmation">Confirm new password</label>
          <br />
          <input type="password" name="password_confirmation" id="user_password_confirmation" autoComplete="off" />
        </div>
        <div className="actions">
          <input type="submit" value="Change my password" disabled={pending} />
        </div>
      </form>
      <Links />
    </>
  );
}
