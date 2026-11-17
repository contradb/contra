import type { Metadata } from "next";
import { A } from "@/components/link";
import { PageContent } from "@/components/page-content";

export const metadata: Metadata = { title: "Not Found" };

/** What a visitor sees at an address with nothing at it, or for a dance, program or person that isn't there. */
export default function NotFound() {
  return (
    <PageContent name="errors-not-found">
      <div className="container">
        <div className="row">
          <div className="col-sm-8 col-sm-offset-2">
            <h1>The page you were looking for doesn&apos;t exist.</h1>
            <p>You may have mistyped the address or the page may have moved.</p>
            <p>
              Try the <A href="/">search page</A>, or ask for <A href="/help">help</A>.
            </p>
          </div>
        </div>
      </div>
    </PageContent>
  );
}
