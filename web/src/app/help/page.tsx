import type { Metadata } from "next";
import { A } from "@/components/link";
import { MailTo } from "@/components/mail-to";
import { PageContent } from "@/components/page-content";
import { coder, helpDesk } from "@/lib/contacts";

export const metadata: Metadata = { title: "Help" };

// The contact addresses are read from the environment when the page is
// requested, not when the site is built.
export const dynamic = "force-dynamic";

export default function HelpPage() {
  const help = helpDesk();
  const bugs = coder();
  return (
    <PageContent name="help-index">
      <div className="container">
        <div className="row">
          <div className="col-sm-8 col-sm-offset-2">
            <h1>Help with ContraDB</h1>

            <dl className="help-faq">
              <dt>Why are we here?</dt>
              <dd>
                <A href="/about">the ‘About’ page</A>
              </dd>
              <dt>How do I enter a dance?</dt>
              <dd>
                <a href="https://youtu.be/1NSr-_tx08s" target="_blank">
                  video tutorial
                </a>
                , and perhaps{" "}
                <a href="https://github.com/contradb/contra/wiki/Curating-Dances" target="_blank">
                  community guidelines for curating dances
                </a>
              </dd>
              <dt>How do I search for dances?</dt>
              <dd>
                <a href="https://github.com/contradb/contra/wiki/Dance-Figure-Filters" target="_blank">
                  wiki page
                </a>
              </dd>
              <dt>What is a gentlespoon?</dt>
              <dd>
                that&apos;s our default dialect. Don&apos;t like it? Log in and adjust it using the{" "}
                <A href="/dialect">dialect editor</A>. There&apos;s a ton you do with dialects, see{" "}
                <a href="https://www.youtube.com/watch?v=ENMyXnJurKc&t=0s" target="_blank">
                  this video tutorial
                </a>
              </dd>
              <dt>Can someone talk me through this?</dt>
              <dd>
                <MailTo email={help.email} label={help.name} /> is happy to help you through using the site
              </dd>
              <dt>
                A dance I wrote is mis-entered, my name is misspelled, or I would like my dance taken down.
              </dt>
              <dd>
                <MailTo email={help.email} label={help.name} /> keeps our data clean and consensual. Contact
                them to add information to a choreographer page representing you.
              </dd>
              <dt>The site has a bug!</dt>
              <dd>
                <MailTo email={bugs.email} label={bugs.name} /> would like to hear about it
              </dd>
              <dt>what are contradb.com&apos;s dance sharing ethics?</dt>
              <dd>
                we&apos;re currently gathering community input, please{" "}
                <a href="https://github.com/contradb/contra/issues/297">participate</a>
              </dd>
            </dl>
          </div>
        </div>
      </div>
    </PageContent>
  );
}
