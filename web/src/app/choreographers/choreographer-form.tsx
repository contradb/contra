"use client";

import { useActionState } from "react";
import { FormErrors } from "@/components/form-errors";
import { SaveIcon } from "@/components/icons";
import { PUBLISH_CHOICES, humanize } from "@/lib/choreographers";
import { type FormState, saveChoreographer } from "./actions";

type Props = {
  choreographer?: { id: number; name: string; publish: string | null; website: string | null };
};

export function ChoreographerForm({ choreographer }: Props) {
  const [state, action, pending] = useActionState<FormState, FormData>(
    saveChoreographer.bind(null, choreographer?.id ?? null),
    { errors: [] },
  );
  return (
    <form action={action}>
      <FormErrors errors={state.errors} thing="choreographer" />
      <div className="choreographer-form-fields-deluxe">
        <div className="field">
          <label htmlFor="choreographer_name">Name</label>
          <br />
          <input type="text" name="name" id="choreographer_name" defaultValue={choreographer?.name ?? ""} />
        </div>
        <div className="field">
          <label htmlFor="choreographer_publish">Publish</label>
          <br />
          <select name="publish" id="choreographer_publish" defaultValue={choreographer?.publish ?? ""}>
            <option value="">Unknown</option>
            {PUBLISH_CHOICES.map((key) => (
              <option key={key} value={key}>
                {humanize(key)}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="choreographer_website">Website</label>
          <br />
          <input type="text" name="website" id="choreographer_website" defaultValue={choreographer?.website ?? ""} />
        </div>
        <div className="actions">
          <button type="submit" className="btn btn-lg btn-success" disabled={pending}>
            <span>
              <SaveIcon /> Save Choreographer
            </span>
          </button>
        </div>
      </div>
    </form>
  );
}
