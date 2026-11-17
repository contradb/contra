import { describe, expect, it } from "vitest";
import {
  type FigureEditorState,
  a1b2Classes,
  addFigure,
  beatsClasses,
  deleteFigureAt,
  duplicateFigureAt,
  initialFigureEditorState,
  moveFigure,
  moveLabel,
  removeSelectedFigure,
  rotateFigures,
  setMove,
  setNote,
  setParameter,
  toggleProgressionAt,
  toggleSelected,
} from "./figure-state";

const moves = (state: FigureEditorState) => state.figures.map((f) => f.alias ?? f.move);
const named = (...names: string[]): FigureEditorState => {
  let state = initialFigureEditorState([{ move: "stand still", parameter_values: [8] }]);
  state = { ...state, figures: names.map((name) => ({ move: "stand still", parameter_values: [8], alias: name })) };
  return state;
};

describe("initialFigureEditorState", () => {
  it("starts an empty dance with eight stand-stills, the last a progression", () => {
    const state = initialFigureEditorState([]);
    expect(state.figures).toHaveLength(8);
    expect(state.figures.every((f) => f.move === "stand still")).toBe(true);
    expect(state.figures.map((f) => f.progression)).toEqual([undefined, undefined, undefined, undefined, undefined, undefined, undefined, 1]);
    expect(state.selected).toBeNull();
  });

  it("copies the figures it is given and learns their aliases", () => {
    const given = [{ move: "do si do", parameter_values: ["partners", 1, 540, 8] as unknown[] }];
    const state = initialFigureEditorState(given);
    expect(state.figures[0].alias).toBe("do si do");
    expect(state.figures[0].parameter_values).not.toBe(given[0].parameter_values);
  });
});

describe("selection", () => {
  it("clicking selects, and clicking again deselects", () => {
    let state = initialFigureEditorState([]);
    state = toggleSelected(state, 3);
    expect(state.selected).toBe(3);
    state = toggleSelected(state, 3);
    expect(state.selected).toBeNull();
  });

  it("fills in parameter values the figure lacks", () => {
    let state = initialFigureEditorState([{ move: "swing", parameter_values: ["partners"] }]);
    state = toggleSelected(state, 0);
    expect(state.figures[0].parameter_values).toEqual(["partners", "none", 8]);
  });
});

describe("add", () => {
  it("adds after the selection and selects the new figure", () => {
    let state = named("a", "b", "c");
    state = { ...state, selected: 1 };
    state = addFigure(state);
    expect(moves(state)).toEqual(["a", "b", "stand still", "c"]);
    expect(state.selected).toBe(2);
  });

  it("adds at the beginning, selected, if nothing is selected", () => {
    const state = addFigure(named("a", "b"));
    expect(moves(state)).toEqual(["stand still", "a", "b"]);
    expect(state.selected).toBe(0);
  });
});

describe("remove", () => {
  it("removes the selection and selects the next-down figure", () => {
    const state = removeSelectedFigure({ ...named("a", "b", "c"), selected: 0 });
    expect(moves(state)).toEqual(["b", "c"]);
    expect(state.selected).toBe(0);
  });

  it("selects the next-up figure when the last one is removed", () => {
    const state = removeSelectedFigure({ ...named("a", "b", "c"), selected: 2 });
    expect(moves(state)).toEqual(["a", "b"]);
    expect(state.selected).toBe(1);
  });

  it("selects nothing when none are left", () => {
    const state = removeSelectedFigure({ ...named("a"), selected: 0 });
    expect(state).toEqual({ figures: [], selected: null });
  });

  it("does nothing without a selection", () => {
    const before = named("a", "b");
    expect(removeSelectedFigure(before)).toBe(before);
  });
});

describe("the figure menu", () => {
  it("deletes a figure and deselects", () => {
    const state = deleteFigureAt({ ...named("a", "b", "c"), selected: 0 }, 1);
    expect(moves(state)).toEqual(["a", "c"]);
    expect(state.selected).toBeNull();
  });

  it("duplicates a figure, putting the copy first", () => {
    let state = named("a", "b");
    state = setParameter(state, 1, 0, 16);
    state = duplicateFigureAt(state, 1);
    expect(state.figures.map((f) => f.parameter_values)).toEqual([[8], [16], [16]]);
    expect(state.figures[1].parameter_values).not.toBe(state.figures[2].parameter_values);
  });

  it("toggles the progression mark", () => {
    let state = named("a", "b");
    state = toggleProgressionAt(state, 1);
    expect(state.figures[1].progression).toBe(1);
    state = toggleProgressionAt(state, 1);
    expect("progression" in state.figures[1]).toBe(false);
  });

  it("moves figures up and down", () => {
    const state = moveFigure({ ...named("a", "b", "c", "d", "e"), selected: 2 }, 4, 2);
    expect(moves(state)).toEqual(["a", "b", "e", "c", "d"]);
    expect(state.selected).toBeNull();
  });

  it("labels the moves", () => {
    expect(moveLabel(4, 2)).toBe("Up 2");
    expect(moveLabel(2, 3)).toBe("Down 1");
    expect(moveLabel(2, 2)).toBe("~");
  });
});

describe("rotate", () => {
  it("puts the last figure first", () => {
    expect(moves(rotateFigures(named("a", "b", "c")))).toEqual(["c", "a", "b"]);
  });
  it("copes with no figures", () => {
    expect(rotateFigures({ figures: [], selected: null }).figures).toEqual([]);
  });
});

describe("editing a figure", () => {
  it("changing the move gives the figure that move's default parameters", () => {
    const state = setMove(named("a"), 0, "swing");
    expect(state.figures[0]).toMatchObject({ move: "swing", alias: "swing", parameter_values: ["partners", "none", 8] });
  });

  it("changing a parameter updates it, and lets the move react", () => {
    let state = setMove(named("a"), 0, "box the gnat");
    state = setParameter(state, 0, 1, true);
    expect(state.figures[0].parameter_values?.[1]).toBe(true);
  });

  it("changing a parameter doesn't touch the figure it was copied from", () => {
    const before = named("a");
    setParameter(before, 0, 0, 16);
    expect(before.figures[0].parameter_values).toEqual([8]);
  });

  it("sets the note", () => {
    expect(setNote(named("a"), 0, "gusto").figures[0].note).toBe("gusto");
  });
});

describe("a1b2Classes", () => {
  const state = initialFigureEditorState([]);
  it("marks where a new 16 beats starts", () => {
    expect(a1b2Classes(state, 0, true)).toBe("new-a1b2");
    expect(a1b2Classes(state, 1, true)).toBe("");
    expect(a1b2Classes(state, 2, true)).toBe("new-a1b2");
  });
  it("marks the end of a dance that ends squarely", () => {
    expect(a1b2Classes(state, 7, true)).toBe("last-a1b2");
  });
});

describe("beatsClasses", () => {
  it("boxes a lone figure's beats", () => {
    expect(beatsClasses(initialFigureEditorState([]), 1, true)).toBe("beats-column-top beats-column-bottom");
  });
  it("opens the box around the selected figure", () => {
    const state = { ...initialFigureEditorState([]), selected: 1 };
    expect(beatsClasses(state, 1, true)).toBe("selected-figure beats-column-top");
    expect(beatsClasses(state, 1, false)).toBe("selected-figure beats-column-bottom");
    expect(beatsClasses(state, 0, true)).toBe("beats-column-top");
  });
  it("flags beats that don't add up", () => {
    const state = setParameter(initialFigureEditorState([]), 0, 0, 0);
    expect(beatsClasses(state, 0, true)).toContain("beats-column-danger");
  });
});
