"use client";

import { useActionState, useState } from "react";
import { FormErrors } from "@/components/form-errors";
import { SaveIcon } from "@/components/icons";
import type { DanceChoice } from "@/lib/program-edit";
import { type ProgramFormState, saveProgram } from "./actions";
import { ActivitiesEditor, type InitialActivity } from "./activities-editor";

type Props = {
  /** the program being edited; null when making a new one */
  programId: number | null;
  title: string;
  activities: InitialActivity[];
  /** the dances the rows can be set to */
  choices: DanceChoice[];
};

export function ProgramForm({ programId, title: initialTitle, activities, choices }: Props) {
  const [state, action, pending] = useActionState<ProgramFormState, FormData>(saveProgram.bind(null, programId), {
    errors: [],
  });
  const [title, setTitle] = useState(initialTitle);

  return (
    <form action={action} className="form-inline">
      <FormErrors errors={state.errors} thing="program" />

      <div className="container">
        <h1 className="field row">
          <input
            type="text"
            id="program_title"
            name="program[title]"
            className="col-xs-12"
            placeholder="Program Title"
            title="Program Title"
            aria-label="Program Title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
          />
        </h1>

        <ActivitiesEditor initial={activities} choices={choices} />

        <div className="actions row">
          <button type="submit" className="col-xs-12 btn btn-lg btn-success" disabled={pending}>
            <span>
              <SaveIcon /> Save Program
            </span>
          </button>
        </div>

        <div className="actions row">
          <h2 className="col-xs-12">
            Create a <em>program</em> of dances
          </h2>
        </div>
        <div className="actions row">
          <p className="col-xs-6">
            You may intersperse your dances with note-only rows, which will display things that aren&apos;t in the
            database, such as &quot;Waltz&quot; and &quot;Break&quot;. Or, if you give both a note and a dance, the dance
            becomes the headline and the note will be the byline.
          </p>

          <div className="col-xs-6">
            <p>You can manipulate rows with checkboxes and the buttons at the top. </p>
            <p>On some devices you can drag and drop rows to reorder them. </p>
            <p>
              You may use{" "}
              <a href="https://guides.github.com/features/mastering-markdown/" target="_">
                Markdown
              </a>{" "}
              in your notes.
            </p>
          </div>
        </div>
      </div>
    </form>
  );
}
