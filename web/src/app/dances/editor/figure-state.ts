// The figure list the dance editor works on, and what its buttons and menus
// do to it. All pure: each function takes the editor's state and returns the
// next one, leaving the old one alone.
import {
  type EditorFigure,
  type Figure,
  alias,
  figureBeats,
  goodBeatsWithContext,
  newFigure,
  parameters,
  sumBeats,
  userChangedMove,
  userChangedParameter,
} from "@/libfigure";

export type FigureEditorState = {
  figures: EditorFigure[];
  /** index of the figure whose parameters are open for editing, if any */
  selected: number | null;
};

const copyFigure = (figure: EditorFigure): EditorFigure => ({
  ...figure,
  ...(figure.parameter_values ? { parameter_values: [...figure.parameter_values] } : {}),
});

/** A new "stand still", with the alias the move menu shows for it. */
export function freshFigure(progression?: number): EditorFigure {
  const figure: EditorFigure = newFigure(progression);
  figure.alias = alias(figure);
  return figure;
}

/** The editor's starting state. A dance with no figures starts with a skeleton of eight. */
export function initialFigureEditorState(figures: Figure[]): FigureEditorState {
  if (figures.length === 0) {
    return {
      figures: [...Array.from({ length: 7 }, () => freshFigure()), freshFigure(1)],
      selected: null,
    };
  }
  return {
    figures: figures.map((figure) => {
      const copy = copyFigure(figure);
      copy.alias = alias(copy);
      return copy;
    }),
    selected: null,
  };
}

const isValidIndex = (state: FigureEditorState, index: number | null): index is number =>
  index !== null && 0 <= index && index < state.figures.length;

/** Click on a figure: open it for editing, or if it's already open, close it. */
export function toggleSelected(state: FigureEditorState, index: number): FigureEditorState {
  if (state.selected === index) return { ...state, selected: null };
  // Older dances may lack values for parameters added since; fill them in.
  const figures = [...state.figures];
  const figure = copyFigure(figures[index]);
  const values = figure.parameter_values ?? [];
  parameters(figure.move as string).forEach((parameter, i) => {
    if (i >= values.length) values[i] = parameter.value;
  });
  figure.parameter_values = values;
  figures[index] = figure;
  return { figures, selected: index };
}

/** The Add button: after the open figure, or at the beginning if none is open. */
export function addFigure(state: FigureEditorState): FigureEditorState {
  const figures = [...state.figures];
  if (isValidIndex(state, state.selected)) {
    figures.splice(state.selected + 1, 0, freshFigure());
    return { figures, selected: state.selected + 1 };
  }
  figures.unshift(freshFigure());
  return { figures, selected: 0 };
}

/** The Remove button: drop the open figure, and open its successor (or predecessor, at the end). */
export function removeSelectedFigure(state: FigureEditorState): FigureEditorState {
  if (!isValidIndex(state, state.selected)) return state;
  const figures = [...state.figures];
  figures.splice(state.selected, 1);
  if (figures.length === 0) return { figures, selected: null };
  return { figures, selected: Math.min(state.selected, figures.length - 1) };
}

/** From the figure's menu: delete it, and close the editor. */
export function deleteFigureAt(state: FigureEditorState, index: number): FigureEditorState {
  if (!isValidIndex(state, index)) return { ...state, selected: null };
  const figures = [...state.figures];
  figures.splice(index, 1);
  return { figures, selected: null };
}

/** From the figure's menu: put a copy of it before it. */
export function duplicateFigureAt(state: FigureEditorState, index: number): FigureEditorState {
  if (!isValidIndex(state, index)) return { ...state, selected: null };
  const figures = [...state.figures];
  figures.splice(index, 0, copyFigure(figures[index]));
  return { figures, selected: null };
}

/** From the figure's menu: add a progression mark, or take it off. */
export function toggleProgressionAt(state: FigureEditorState, index: number): FigureEditorState {
  const figures = [...state.figures];
  const { progression, ...rest } = figures[index];
  figures[index] = progression ? rest : { ...rest, progression: 1 };
  return { ...state, figures };
}

/** From the figure's menu: move it to another position in the list. */
export function moveFigure(state: FigureEditorState, from: number, to: number): FigureEditorState {
  const figures = [...state.figures];
  figures.splice(to, 0, figures.splice(from, 1)[0]);
  return { figures, selected: null };
}

/** "Up 2", "Down 1": what the menu calls moving a figure from one place to another. */
export function moveLabel(from: number, to: number): string {
  if (to === from) return "~";
  return to < from ? `Up ${from - to}` : `Down ${to - from}`;
}

/** The Rotate button: the last figure becomes the first. */
export function rotateFigures(state: FigureEditorState): FigureEditorState {
  if (state.figures.length === 0) return { ...state, selected: null };
  const figures = [...state.figures];
  figures.unshift(figures.pop() as EditorFigure);
  return { figures, selected: null };
}

function withFigureChanged(
  state: FigureEditorState,
  index: number,
  change: (figure: EditorFigure) => void,
): FigureEditorState {
  const figures = [...state.figures];
  const figure = copyFigure(figures[index]);
  change(figure);
  figures[index] = figure;
  return { ...state, figures };
}

/** The user picked a move (or an alias of one) from the menu. */
export function setMove(state: FigureEditorState, index: number, moveAlias: string): FigureEditorState {
  return withFigureChanged(state, index, (figure) => {
    figure.alias = moveAlias;
    userChangedMove(figure);
  });
}

export function setParameter(state: FigureEditorState, index: number, parameterIndex: number, value: unknown): FigureEditorState {
  return withFigureChanged(state, index, (figure) => {
    const values = figure.parameter_values ?? (figure.parameter_values = []);
    values[parameterIndex] = value;
    userChangedParameter(figure, parameterIndex);
  });
}

export function setNote(state: FigureEditorState, index: number, note: string): FigureEditorState {
  return withFigureChanged(state, index, (figure) => {
    figure.note = note;
  });
}

// ---------------------------------------------------------------- appearance

const startBeat = (figures: Figure[], index: number) => sumBeats(figures, index);

function startsNewA1B2(figures: Figure[], index: number): boolean {
  return startBeat(figures, index) % 16 === 0 && figureBeats(figures[index]) > 0;
}

function endsDanceSquarely(figures: Figure[], index: number): boolean {
  return index === figures.length - 1 && sumBeats(figures) % 16 === 0;
}

/** CSS classes for the A1/B2 label cell, drawing lines between the dance's parts. */
export function a1b2Classes(state: FigureEditorState, index: number, isTop: boolean): string {
  const isOpen = state.selected === index;
  const start = isTop && startsNewA1B2(state.figures, index) ? ["new-a1b2"] : [];
  const end = endsDanceSquarely(state.figures, index) && !(isOpen && isTop) ? ["last-a1b2"] : [];
  return [...start, ...end].join(" ");
}

/** CSS classes for the beats cell, boxing the open figure and flagging odd beat counts. */
export function beatsClasses(state: FigureEditorState, index: number, isTop: boolean): string {
  const isOpen = state.selected === index;
  const nextIsOpen = state.selected === index + 1;
  const topBottom = isTop
    ? isOpen || nextIsOpen
      ? ["beats-column-top"]
      : ["beats-column-top", "beats-column-bottom"]
    : ["beats-column-bottom"];
  return [
    ...(isOpen ? ["selected-figure"] : []),
    ...topBottom,
    ...(goodBeatsWithContext(state.figures, index) ? [] : ["beats-column-danger"]),
  ].join(" ");
}
