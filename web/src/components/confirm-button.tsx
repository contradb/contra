"use client";

import type { ReactNode } from "react";

type Props = {
  /** the server action to run once the visitor confirms */
  action: () => Promise<void>;
  confirm: string;
  className?: string;
  children: ReactNode;
};

/** A button that asks "are you sure?" and then runs a server action. */
export function ConfirmButton({ action, confirm, className, children }: Props) {
  return (
    <form action={action} style={{ display: "inline" }}>
      <button
        type="submit"
        className={className}
        onClick={(event) => {
          if (!window.confirm(confirm)) event.preventDefault();
        }}
      >
        {children}
      </button>
    </form>
  );
}
