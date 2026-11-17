"use client";

import { useEffect, useState } from "react";
import { Toggle } from "./toggle";

/**
 * Switches "lingo lines" on and off: the underlines and strike-throughs that
 * show which words in a dance's free text are dance terms, and which are
 * terms the reader's dialect has replaced. The stylesheet does the work,
 * keyed off data-lingo-lines.
 */
export function ValidationToggle({ initiallyOn }: { initiallyOn: boolean }) {
  const [on, setOn] = useState(initiallyOn);
  // The stylesheet already hides lingo lines from the server-rendered page;
  // this class on <body> says the same thing to anything else that wants to
  // know, as the Rails app's script did.
  useEffect(() => {
    document.body.classList.toggle("no-lingo-lines", !on);
    return () => document.body.classList.remove("no-lingo-lines");
  }, [on]);
  return (
    <div className="validation-toggle-partial" data-lingo-lines={on ? "on" : "off"}>
      <div>
        <Toggle
          className="validation-toggle"
          name="validation"
          on="Validate"
          size="small"
          checked={on}
          onChange={setOn}
          aria-label="validation"
        />
      </div>
      <p className="understated" style={{ marginTop: "0.5em" }}>
        toggle validations for common dance entry errors, e.g. typing &apos;gentlemen&apos; when you&apos;re
        using &apos;leads&apos;
      </p>
    </div>
  );
}
