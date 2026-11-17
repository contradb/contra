import type { Metadata } from "next";
import { A } from "@/components/link";
import { PageContent } from "@/components/page-content";

export const metadata: Metadata = { title: "About" };

/** 2015-2022 and 2026 onward: the years the site has been worked on. */
function copyrightYears(thisYear: number): string {
  const years: number[] = [];
  for (let year = 2015; year <= 2022; year++) years.push(year);
  for (let year = 2026; year <= thisYear; year++) years.push(year);
  return years.join(",");
}

export default function AboutPage() {
  return (
    <PageContent name="about-index">
      <div className="container">
        <div className="row">
          <div className="col-sm-8 col-sm-offset-2">
            <h1 style={{ marginBottom: "1em" }}>Find great dances with ContraDB</h1>

            <p>
              What&apos;s faster than a pack of index cards, can&apos;t be lost, and lets you search your
              favorite figure combinations? It&apos;s ContraDB.com&mdash;sculpt programs choosing from every
              dance in your box, instead of just the ones with catchy names.
            </p>
            <br />

            <p>Today you can</p>
            <ul>
              <li> enter a dance with your smartphone, as fast as you could write a card</li>
              <li> find figure combinations (or exclude figures) to match your audience</li>
              <li>
                {" "}
                see dances in your own dialect, share dances in your own dialect --- when logged in, head to{" "}
                <A href="/dialect">dialects</A> to customize your terms
              </li>
              <li> create programs</li>
            </ul>
            <br />

            <p>
              In the future you will <i>also</i> be able to
            </p>
            <ul>
              <li> vizualize and analyze your program as you create it</li>
              <li> sort and index dances with tags</li>
            </ul>
            <br />

            <p>If this tool improves your life: help improve it right back!</p>
            <ul>
              <li>enter more dances</li>
              <li>create programs</li>
              <li>verify people&apos;s dances when you call them</li>
            </ul>
            <p>
              <A href="/help">Here&apos;s a little documentation</A>.
            </p>

            <hr />

            <div className="understated">
              <p>
                ContraDB is Free software, released under the{" "}
                <a href="http://www.gnu.org/licenses/agpl-3.0.en.html">AGPL3 license</a>. The{" "}
                <a href="http://github.com/contradb/contra">source code</a> is on Github.
              </p>

              <p>ContraDB copyright {copyrightYears(new Date().getFullYear())} by David Morse.</p>
            </div>
          </div>
        </div>
      </div>
    </PageContent>
  );
}
