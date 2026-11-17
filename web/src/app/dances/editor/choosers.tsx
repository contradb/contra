"use client";

// The inputs for a figure's parameters. Each parameter names the kind of
// chooser it wants ("chooser_boolean", "chooser_dancers", ...); this file
// says what each kind looks like in the dance editor.
import {
  type ChooserName,
  type Dialect,
  anglesForMove,
  chooser,
  dancerChooserNames,
  dancerMenuForChooser,
  dancerMenuLabel,
  degreesToPlaces,
  degreesToRotations,
  heyLengthMenu,
  heyLengthSubstitution,
  wristGrips,
} from "@/libfigure";

type Choice = { value: unknown; label: string };

const choices = (...pairs: [unknown, string][]): Choice[] => pairs.map(([value, label]) => ({ value, label }));
const same = (...values: string[]): Choice[] => values.map((value) => ({ value, label: value }));

const RADIOS: Partial<Record<ChooserName, { choices: Choice[]; multiline?: boolean }>> = {
  chooser_spin: { choices: choices([true, "clockwise"], [false, "ccw"]) },
  chooser_left_right_spin: { choices: choices([true, "left"], [false, "right"]) },
  chooser_right_left_hand: { choices: choices([false, "left"], [true, "right"]) },
  chooser_right_left_shoulder: { choices: choices([false, "left"], [true, "right"]) },
  chooser_march_facing: { choices: same("forward", "forward then backward", "backward"), multiline: true },
  chooser_slide: { choices: choices([true, "left"], [false, "right"]) },
  chooser_slice_increment: { choices: same("couple", "dancer") },
  chooser_give: { choices: choices([true, "give & take"], [false, "take"]) },
  chooser_go_back: { choices: choices([true, "forward & back"], [false, "forward"]), multiline: true },
  chooser_half_or_full: { choices: choices([0.5, "half"], [1, "full"]) },
  chooser_swing_prefix: { choices: same("none", "balance", "meltdown") },
};

const SELECTS: Partial<Record<ChooserName, Choice[]>> = {
  chooser_beats: [8, 16, 0, 1, 2, 3, 4, 5, 6, 7, 8, 10, 12, 14, 16, 20, 24, 32, 48, 64].map((n) => ({
    value: n,
    label: String(n),
  })),
  chooser_star_grip: wristGrips.map((grip) => ({ value: grip, label: grip })),
  chooser_set_direction: choices(
    ["along", "along the set"],
    ["across", "across the set"],
    ["right diagonal", "right diagonal"],
    ["left diagonal", "left diagonal"],
  ),
  chooser_set_direction_acrossish: choices(
    ["across", "across the set"],
    ["right diagonal", "right diagonal"],
    ["left diagonal", "left diagonal"],
  ),
  chooser_set_direction_grid: choices(["along", "along the set"], ["across", "across the set"]),
  chooser_set_direction_figure_8: same("", "above", "below", "across"),
  chooser_gate_direction: choices(
    ["up", "up the set"],
    ["down", "down the set"],
    ["in", "into the set"],
    ["out", "out of the set"],
  ),
  chooser_slice_return: choices(["straight", "straight back"], ["diagonal", "diagonal back"], ["none", "none"]),
  chooser_all_or_center_or_outsides: same("all", "center", "outsides"),
  chooser_down_the_hall_ender: choices(
    ["", ""],
    ["turn-couple", "turn as a couple"],
    ["turn-alone", "turn alone"],
    ["circle", "bend into a ring"],
    ["cozy", "cozy line"],
    ["cloverleaf", "cloverleaf"],
    ["thread-needle", "thread the needle"],
    ["right-high", "right hand high, left hand low"],
    ["sliding-doors", "sliding doors"],
  ),
  chooser_zig_zag_ender: choices(["", "none"], ["ring", "into a ring"], ["allemande", "trailing two catch hands"]),
};

/** The choices for a chooser that depends on the move or the dialect, else undefined. */
function computedChoices(name: ChooserName, move: string, dialect: Dialect): Choice[] | undefined {
  if (name === "chooser_revolutions" || name === "chooser_places") {
    const label = name === "chooser_revolutions" ? degreesToRotations : degreesToPlaces;
    return anglesForMove(move).map((angle) => ({ value: angle, label: label(angle) }));
  }
  if (name === "chooser_hey_length") {
    return heyLengthMenu.map((hey) => ({ value: hey, label: heyLengthSubstitution(hey, dialect) }));
  }
  if (dancerChooserNames().includes(name)) {
    return dancerMenuForChooser(chooser(name)).map((dancers) => ({
      value: dancers,
      label: dancerMenuLabel(dancers, dialect),
    }));
  }
  return undefined;
}

type Props = {
  name: ChooserName;
  value: unknown;
  onChange: (value: unknown) => void;
  /** the figure's move, which some choosers' choices depend on */
  move: string;
  /** the dialect the figures are shown in, for dancer names */
  dialect: Dialect;
  /** distinguishes this parameter's radio buttons from every other's */
  groupName: string;
};

/** The right input for one parameter of a figure. */
export function ParameterChooser({ name, value, onChange, move, dialect, groupName }: Props) {
  if (name === "chooser_boolean") {
    return (
      <input
        type="checkbox"
        className="balance_edit"
        checked={value === true}
        onChange={(event) => onChange(event.target.checked)}
      />
    );
  }
  if (name === "chooser_text") {
    return (
      <input
        type="text"
        className="form-control"
        value={typeof value === "string" ? value : ""}
        onChange={(event) => onChange(event.target.value)}
      />
    );
  }
  const radios = RADIOS[name];
  if (radios) {
    return (
      <>
        {radios.choices.map((choice) => (
          <label key={String(choice.value)} className={`radio-tweaks${radios.multiline ? " figure-multiline-radio" : ""}`}>
            <input
              type="radio"
              name={groupName}
              value={String(choice.value)}
              checked={value === choice.value}
              onChange={() => onChange(choice.value)}
            />{" "}
            {choice.label}
          </label>
        ))}
      </>
    );
  }
  const options = SELECTS[name] ?? computedChoices(name, move, dialect);
  if (options) {
    // Option values are the parameter's value as text. Some menus list a
    // value twice (8 and 16 beats come first, then again in order), and the
    // first one stands for both.
    const known = options.some((option) => option.value === value);
    return (
      <select
        className="form-control"
        value={known ? String(value) : ""}
        onChange={(event) =>
          onChange(options.find((option) => String(option.value) === event.target.value)?.value)
        }
      >
        {!known && <option value="" />}
        {options.map((option, i) => (
          <option key={i} value={String(option.value)}>
            {option.label}
          </option>
        ))}
      </select>
    );
  }
  return <div>Unimplemented chooser {name}</div>;
}
