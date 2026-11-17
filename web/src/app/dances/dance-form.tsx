"use client";

import { Fragment, useActionState, useState } from "react";
import { FormErrors } from "@/components/form-errors";
import { SaveIcon } from "@/components/icons";
import { HOOK_MAX_LENGTH, START_TYPE_SUGGESTIONS } from "@/lib/dance-edit";
import type { DancePublish } from "@/db/schema";
import type { Dialect, Figure } from "@/libfigure";
import { type DanceFormState, saveDance } from "./actions";
import { FigureEditor } from "./editor/figure-editor";

/** What the form starts out holding. Text is in the user's dialect. */
export type DanceFormInitial = {
  title: string;
  choreographerName: string;
  startType: string;
  preamble: string;
  figures: Figure[];
  notes: string;
  hook: string;
  publish: DancePublish;
};

type Props = {
  /** the dance being edited; null when making a new one */
  danceId: number | null;
  initial: DanceFormInitial;
  /** the user's dialect, with text_in_dialect set */
  dialect: Dialect;
  /** every choreographer's name, to suggest as the user types */
  choreographerNames: string[];
  /** when composing a variation, the title of the dance it varies */
  copiedTitle?: string;
};

const MARKDOWN_ADVERTISEMENT = (
  <div className="fiddly-explanation hide-at-low-res">
    may use{" "}
    <a href="https://guides.github.com/features/mastering-markdown/#examples" target="_">
      markdown
    </a>{" "}
    formatting &mdash; translated into dialect
  </div>
);

const SHARING: { value: DancePublish; label: string }[] = [
  { value: "all", label: "everywhere" },
  { value: "sketchbook", label: "sketchbook" },
  { value: "off", label: "private" },
];

export function DanceForm({ danceId, initial, dialect, choreographerNames, copiedTitle }: Props) {
  const [state, action, pending] = useActionState<DanceFormState, FormData>(saveDance.bind(null, danceId), {
    errors: [],
  });
  const [title, setTitle] = useState(initial.title.trim() === "" ? "Untitled" : initial.title);
  const [choreographerName, setChoreographerName] = useState(initial.choreographerName);
  const [startType, setStartType] = useState(initial.startType);
  const [preamble, setPreamble] = useState(initial.preamble);
  const [notes, setNotes] = useState(initial.notes);
  const [hook, setHook] = useState(initial.hook);
  const [publish, setPublish] = useState(initial.publish);

  return (
    <div className="dance-editor">
      <form action={action}>
        <FormErrors errors={state.errors} thing="dance" />

        {copiedTitle !== undefined && (
          <section>
            <div>
              Composing a variation of <strong>{copiedTitle}</strong>
            </div>
          </section>
        )}

        <section className="dance-header-editors">
          <input
            type="text"
            id="dance_title"
            name="dance[title]"
            className="dance-title-edit form-control input-lg"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
          />
          <input
            type="text"
            id="choreographer-autocomplete"
            name="dance[choreographer_name]"
            placeholder="Choreographer"
            className="form-control"
            list="choreographer-names"
            autoComplete="off"
            value={choreographerName}
            onChange={(event) => setChoreographerName(event.target.value)}
          />
          <datalist id="choreographer-names">
            {choreographerNames.map((name) => (
              <option key={name} value={name} />
            ))}
          </datalist>
          <input
            type="text"
            id="start-type-autocomplete"
            name="dance[start_type]"
            placeholder="Formation"
            className="form-control"
            list="start-types"
            autoComplete="off"
            value={startType}
            onChange={(event) => setStartType(event.target.value)}
          />
          <datalist id="start-types">
            {START_TYPE_SUGGESTIONS.map((suggestion) => (
              <option key={suggestion} value={suggestion} />
            ))}
          </datalist>
        </section>

        <section>
          <label htmlFor="dance_preamble">Preamble</label>
          <textarea
            id="dance_preamble"
            name="dance[preamble]"
            className="form-control"
            rows={2}
            placeholder="Instruct dancers on how to get into formations such as wavy lines. Instruct dancers to identify out-of-set dancers like shadows."
            value={preamble}
            onChange={(event) => setPreamble(event.target.value)}
          />
          {MARKDOWN_ADVERTISEMENT}
        </section>

        <section>
          <FigureEditor figures={initial.figures} dialect={dialect} />
        </section>

        <section>
          <div className="field" id="dance-notes">
            <label htmlFor="dance_notes">Notes</label>
            <textarea
              id="dance_notes"
              name="dance[notes]"
              className="form-control"
              rows={3}
              placeholder="include nuanced teaching notes, history, and links to other representations of the dance"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
            />
            {MARKDOWN_ADVERTISEMENT}
          </div>
        </section>

        <section>
          <label htmlFor="dance_hook">Hook</label>
          <input
            type="text"
            id="dance_hook"
            name="dance[hook]"
            className="form-control"
            maxLength={HOOK_MAX_LENGTH}
            placeholder="catches out of Rory O'More spins"
            value={hook}
            onChange={(event) => setHook(event.target.value)}
          />
          <div className="fiddly-explanation">
            briefly: what niche does ths dance fill? <span className="hide-at-low-res">&mdash; translated into dialect</span>{" "}
            &mdash; {HOOK_MAX_LENGTH - hook.length} characters remaining
          </div>
        </section>

        <section>
          <label>Share</label>
          <div className="publish-edit">
            {SHARING.map(({ value, label }) => (
              <Fragment key={value}>
                <label htmlFor={`dance_publish_${value}`}>
                  <input
                    type="radio"
                    id={`dance_publish_${value}`}
                    name="dance[publish]"
                    value={value}
                    checked={publish === value}
                    onChange={() => setPublish(value)}
                  />{" "}
                  {label}
                </label>{" "}
              </Fragment>
            ))}
          </div>
        </section>

        <section>
          <div className="actions">
            <button type="submit" className="update-dance btn btn-lg btn-success" disabled={pending}>
              <span>
                <SaveIcon /> Save Dance
              </span>
            </button>
          </div>
        </section>
        <br />
      </form>
    </div>
  );
}
