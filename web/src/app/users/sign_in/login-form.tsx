"use client";

import { useActionState } from "react";
import { A } from "@/components/link";
import { type FormState, login } from "../actions";

export function LoginForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(login, { errors: [] });
  return (
    <div className="container" style={{ maxWidth: "40em" }}>
      {state.errors.map((error) => (
        <p key={error} className="alert" role="alert">
          {error}
        </p>
      ))}
      <form action={action}>
        <div className="row field">
          <p className="col-sm-4 contra-label">Email:</p>
          <input
            type="email"
            name="email"
            id="user_email"
            aria-label="Email"
            className="col-sm-8"
            autoComplete="email"
            autoFocus
            defaultValue={state.values?.email ?? ""}
          />
        </div>

        <div className="row field">
          <p className="col-sm-4 contra-label">Password:</p>
          <input
            type="password"
            name="password"
            id="user_password"
            aria-label="Password"
            className="col-sm-8"
            autoComplete="current-password"
          />
        </div>

        <div className="row">
          <div className="col-sm-4" />
          <input type="submit" value="Login" className="col-sm-2 actions btn btn-success btn-med" disabled={pending} />
          <div className="field col-sm-6">
            <input type="checkbox" name="remember_me" id="user_remember_me" value="1" />{" "}
            <label htmlFor="user_remember_me">Remember me</label>
          </div>
        </div>
      </form>

      <div className="row" style={{ marginTop: "10px" }}>
        <div className="col-sm-4" />
        <A href="/users/sign_up" className="btn btn-default btn-med col-sm-2">
          Sign Up
        </A>
        <A href="/users/password/new" className="btn btn-default btn-med col-sm-4">
          Forgot password?
        </A>
      </div>
    </div>
  );
}
