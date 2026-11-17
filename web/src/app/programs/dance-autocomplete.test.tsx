// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import { danceChoices } from "@/lib/program-edit";
import { DanceAutocomplete } from "./dance-autocomplete";

const choices = danceChoices([
  { id: 1, title: "Call Me", choreographer: "Cary Ravitz" },
  { id: 2, title: "Rendezvous", choreographer: "Al Olson" },
  { id: 3, title: "Bonnie Hey", choreographer: "Cary Ravitz" },
]);
const choicesById = new Map(choices.map((choice) => [choice.id, choice]));

/** the box, keeping its own chosen dance as the program editor does for a row */
function Box({ start = null }: { start?: number | null }) {
  const [danceId, setDanceId] = useState<number | null>(start);
  return (
    <>
      <DanceAutocomplete id="row" choices={choices} choicesById={choicesById} danceId={danceId} onChange={setDanceId} />
      <output data-testid="chosen">{String(danceId)}</output>
    </>
  );
}

const input = () => screen.getByRole("combobox") as HTMLInputElement;
const chosen = () => screen.getByTestId("chosen").textContent;
const type = (text: string) => fireEvent.change(input(), { target: { value: text } });

describe("DanceAutocomplete", () => {
  it("suggests nothing for fewer than two letters", () => {
    render(<Box />);
    type("c");
    expect(screen.queryAllByRole("option")).toHaveLength(0);
  });

  it("suggests dances whose labels contain what was typed", () => {
    render(<Box />);
    type("ravitz");
    expect(screen.getAllByRole("option").map((o) => o.textContent)).toEqual([
      "Call Me by Cary Ravitz",
      "Bonnie Hey by Cary Ravitz",
    ]);
  });

  it("picks a suggestion by click", () => {
    render(<Box />);
    type("rendez");
    fireEvent.click(screen.getByRole("option"));
    expect(chosen()).toBe("2");
    expect(input().value).toBe("Rendezvous by Al Olson");
    expect(screen.queryAllByRole("option")).toHaveLength(0);
  });

  it("picks with the arrow keys and Enter, without submitting the form", () => {
    render(<Box />);
    type("ravitz");
    fireEvent.keyDown(input(), { key: "ArrowDown" });
    expect(screen.getAllByRole("option")[1]).toHaveAttribute("aria-selected", "true");
    const enter = fireEvent.keyDown(input(), { key: "Enter" });
    expect(enter).toBe(false); // preventDefault was called
    expect(chosen()).toBe("3");
  });

  it("lets go of the dance when the user types again", () => {
    render(<Box start={1} />);
    expect(input().value).toBe("Call Me by Cary Ravitz");
    type("Call Me by Cary Ravitzz");
    expect(chosen()).toBe("null");
  });

  it("empties the box on leaving it with nothing picked", () => {
    render(<Box />);
    type("nothing like this");
    fireEvent.blur(input());
    expect(input().value).toBe("");
    expect(chosen()).toBe("null");
  });

  it("keeps the chosen dance on leaving the box", () => {
    render(<Box start={2} />);
    fireEvent.blur(input());
    expect(input().value).toBe("Rendezvous by Al Olson");
    expect(chosen()).toBe("2");
  });

  it("keeps, and says so, a dance the user can't search for", () => {
    render(<Box start={99} />);
    expect(input().value).toBe("(a dance you can't see, #99)");
    expect(chosen()).toBe("99");
  });

  it("closes the suggestions on escape", () => {
    render(<Box />);
    type("ravitz");
    fireEvent.keyDown(input(), { key: "Escape" });
    expect(screen.queryAllByRole("option")).toHaveLength(0);
  });
});
