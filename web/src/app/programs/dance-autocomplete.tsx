"use client";

import { type KeyboardEvent, useState } from "react";
import { type DanceChoice, matchingDances } from "@/lib/program-edit";

type Props = {
  id: string;
  choices: DanceChoice[];
  /** the dance chosen, if any */
  danceId: number | null;
  /** every choice, by id, for finding the label of `danceId` */
  choicesById: Map<number, DanceChoice>;
  onChange: (danceId: number | null) => void;
};

/** A piece of a label with the part the user typed picked out. */
function Highlighted({ text, typed }: { text: string; typed: string }) {
  const at = text.toLowerCase().indexOf(typed.trim().toLowerCase());
  if (at < 0) return <>{text}</>;
  const end = at + typed.trim().length;
  return (
    <>
      {text.slice(0, at)}
      <span className="autocomplete-match-text">{text.slice(at, end)}</span>
      {text.slice(end)}
    </>
  );
}

/**
 * A text box that suggests dances as you type (two letters or more) and
 * stays on the one you pick. Typing again lets go of the dance; leaving the
 * box with nothing picked empties it, so the box always says what will be
 * saved.
 */
export function DanceAutocomplete({ id, choices, danceId, choicesById, onChange }: Props) {
  // what's being typed, or null while the box shows the chosen dance
  const [typed, setTyped] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(0);

  const chosen = danceId === null ? undefined : choicesById.get(danceId);
  // a dance the user can't search for (made private since) stays in the program
  const shown = typed ?? chosen?.displayText ?? (danceId === null ? "" : `(a dance you can't see, #${danceId})`);
  const matches = typed === null ? [] : matchingDances(choices, typed);

  const pick = (choice: DanceChoice) => {
    onChange(choice.id);
    setTyped(null);
    setOpen(false);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown" && matches.length > 0) {
      event.preventDefault();
      setOpen(true);
      setHighlight((highlight + 1) % matches.length);
    } else if (event.key === "ArrowUp" && matches.length > 0) {
      event.preventDefault();
      setHighlight((highlight + matches.length - 1) % matches.length);
    } else if (event.key === "Enter" && open && matches.length > 0) {
      event.preventDefault(); // don't save the program
      pick(matches[Math.min(highlight, matches.length - 1)]);
    } else if (event.key === "Escape") {
      setOpen(false);
    }
  };

  return (
    <div className="angucomplete-holder">
      <input
        type="text"
        id={`${id}_value`}
        className="activity-dance col-xs-6"
        placeholder="Dance"
        maxLength={100}
        autoComplete="off"
        aria-label="dance"
        title="dance"
        role="combobox"
        aria-expanded={open && matches.length > 0}
        aria-controls={`${id}_listbox`}
        value={shown}
        onChange={(event) => {
          if (danceId !== null) onChange(null);
          setTyped(event.target.value);
          setOpen(true);
          setHighlight(0);
        }}
        onKeyDown={onKeyDown}
        onBlur={() => {
          setOpen(false);
          setTyped(null);
        }}
      />
      {open && matches.length > 0 && (
        <ul className="angucomplete-dropdown dance-autocomplete-dropdown" id={`${id}_listbox`} role="listbox">
          {matches.map((choice, i) => (
            <li
              key={choice.id}
              role="option"
              aria-selected={i === highlight}
              className={`angucomplete-row${i === highlight ? " angucomplete-selected-row" : ""}`}
              // keep the input focused, so the click isn't pre-empted by blur
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => pick(choice)}
              onMouseEnter={() => setHighlight(i)}
            >
              <Highlighted text={choice.displayText} typed={typed ?? ""} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
