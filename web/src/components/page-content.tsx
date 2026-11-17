import type { ReactNode } from "react";

/**
 * Wraps a page's content in the class the stylesheets key off, named for the
 * Rails controller and action the page came from: "dances-show-content".
 */
export function PageContent({ name, children }: { name: string; children: ReactNode }) {
  return <div className={`${name}-content`}>{children}</div>;
}
