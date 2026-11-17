"use client";

import { A } from "@/components/link";
import { PageContent } from "@/components/page-content";

/** What a visitor sees when a page breaks: the site around it still works. */
export default function ErrorPage({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return (
    <PageContent name="errors-internal-server-error">
      <div className="container">
        <div className="row">
          <div className="col-sm-8 col-sm-offset-2">
            <h1>We&apos;re sorry, but something went wrong.</h1>
            <p>
              <button type="button" className="btn btn-default" onClick={() => retry()}>
                Try again
              </button>{" "}
              or go to the <A href="/">search page</A>. If it keeps happening, please <A href="/help">tell us</A>.
            </p>
            {error.digest && <p className="understated">Mention this code if you do: {error.digest}</p>}
          </div>
        </div>
      </div>
    </PageContent>
  );
}
