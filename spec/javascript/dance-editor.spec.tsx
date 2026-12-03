import { goodBeatsWithContext } from "libfigure/define-figure"

import {
  classesForFigureA1B2,
  classesForFigureBeats,
  indexEndsDanceSquarely,
  indexStartsNewA1B2,
  menuMoveLabel,
  normalizeChooserValue,
} from "../../app/javascript/dance-editor/figure-layout"
import {
  changeFigureMove,
  changeFigureParameter,
  initialFigures,
  serializeFigures,
  type DanceFigure,
} from "../../app/javascript/dance-editor/model"

const standStill = (): DanceFigure => ({
  move: "stand still",
  parameter_values: [8],
})

const eightFigures = (): DanceFigure[] =>
  Array.from({ length: 8 }, () => standStill())

describe("figure layout", () => {
  test("A1/B2 markers start on 16-beat boundaries", () => {
    const figures = eightFigures()
    expect(indexStartsNewA1B2(figures, 0)).toBe(true)
    expect(indexStartsNewA1B2(figures, 1)).toBe(false)
    expect(indexStartsNewA1B2(figures, 2)).toBe(true)
    expect(indexStartsNewA1B2(figures, 4)).toBe(true)
    expect(indexStartsNewA1B2(figures, 6)).toBe(true)
    expect(indexStartsNewA1B2(figures, 7)).toBe(false)

    expect(classesForFigureA1B2(figures, 0, [], true)).toBe("new-a1b2")
    expect(classesForFigureA1B2(figures, 1, [], true)).toBe("")
    expect(classesForFigureA1B2(figures, 7, [], true)).toBe("last-a1b2")
    // an open figure does not get the closing rule on its top half
    expect(classesForFigureA1B2(figures, 7, [7], true)).toBe("")
    expect(classesForFigureA1B2(figures, 7, [7], false)).toBe("last-a1b2")
  })

  test("dance end is only marked when the total is a square 16", () => {
    expect(indexEndsDanceSquarely([standStill(), standStill()], 1)).toBe(true)
    expect(
      indexEndsDanceSquarely(
        [standStill(), { move: "balance the ring", parameter_values: [4] }],
        1
      )
    ).toBe(false)
    expect(indexEndsDanceSquarely([standStill()], 0)).toBe(false)
  })

  test("zero beat figures do not start a new A1/B2", () => {
    const figures = [
      standStill(),
      { move: "form long waves", parameter_values: ["gentlespoons", 0] },
      standStill(),
    ]
    expect(indexStartsNewA1B2(figures, 1)).toBe(false)
    expect(indexStartsNewA1B2(figures, 2)).toBe(false)
  })

  test("selected and dangerous beat cells get the right classes", () => {
    const figures = eightFigures()
    expect(classesForFigureBeats(figures, 0, [], true)).toBe(
      "beats-column-top beats-column-bottom"
    )
    expect(classesForFigureBeats(figures, 0, [0], true)).toBe(
      "selected-figure beats-column-top"
    )
    expect(classesForFigureBeats(figures, 0, [0], false)).toBe(
      "selected-figure beats-column-bottom"
    )
    expect(classesForFigureBeats(figures, 0, [1], true)).toBe(
      "beats-column-top"
    )
  })

  test("swing beat alignment decides whether beats are dangerous", () => {
    const aligned: DanceFigure = {
      move: "swing",
      parameter_values: ["neighbors", "none", 16],
    }
    const short: DanceFigure = {
      move: "swing",
      parameter_values: ["neighbors", "none", 8],
    }
    expect(goodBeatsWithContext([aligned], 0)).toBe(true)
    expect(goodBeatsWithContext([short], 0)).toBe(false)
    expect(classesForFigureBeats([aligned], 0, [], true)).not.toContain(
      "beats-column-danger"
    )
    expect(classesForFigureBeats([short], 0, [], true)).toContain(
      "beats-column-danger"
    )

    const balancedBoxTheGnat: DanceFigure = {
      move: "box the gnat",
      parameter_values: ["partners", true, true, 8],
    }
    const unbalancedBoxTheGnat: DanceFigure = {
      move: "box the gnat",
      parameter_values: ["partners", false, true, 8],
    }
    expect(goodBeatsWithContext([balancedBoxTheGnat], 0)).toBe(true)
    expect(goodBeatsWithContext([unbalancedBoxTheGnat], 0)).toBe(false)
  })

  test("move menu labels say up, down, or same", () => {
    expect(menuMoveLabel(4, 2)).toBe("Up 2")
    expect(menuMoveLabel(2, 4)).toBe("Down 2")
    expect(menuMoveLabel(3, 3)).toBe("~")
  })

  test("chooser values normalize to the types the JSON expects", () => {
    expect(normalizeChooserValue("chooser_beats", "16")).toBe(16)
    expect(normalizeChooserValue("chooser_places", "270")).toBe(270)
    expect(normalizeChooserValue("chooser_half_or_full", "0.5")).toBe(0.5)
    expect(normalizeChooserValue("chooser_swing_prefix", "balance")).toBe(
      "balance"
    )
    expect(normalizeChooserValue("chooser_hey_length", "ladles%%2")).toBe(
      "ladles%%2"
    )
  })
})

describe("figure model", () => {
  test("a new dance gets eight stand still figures, last progresses", () => {
    const figures = initialFigures([])
    expect(figures).toHaveLength(8)
    expect(figures.every((figure) => figure.move === "stand still")).toBe(true)
    expect(figures[7].progression).toBe(1)
    expect(figures.slice(0, 7).every((figure) => !figure.progression)).toBe(
      true
    )
  })

  test("saved aliases are restored and defaults are filled in", () => {
    const figures = initialFigures([
      { move: "swing", parameter_values: ["neighbors", "none", 16] },
      { move: "box the gnat", parameter_values: ["partners"] },
    ])
    expect(figures[0].alias).toBe("swing")
    expect(figures[1].parameter_values).toEqual(["partners", false, true, 4])
    expect(figures[1].alias).toBe("box the gnat")
  })

  test("changing swing prefix updates beats and the alias like the old editor", () => {
    const swing: DanceFigure = {
      move: "swing",
      parameter_values: ["neighbors", "none", 8],
      alias: "swing",
    }
    const balanced = changeFigureParameter(swing, 1, "balance")
    expect(balanced.parameter_values).toEqual(["neighbors", "balance", 16])
    expect(balanced.alias).toBe("swing")

    const meltdown = changeFigureParameter(swing, 1, "meltdown")
    expect(meltdown.parameter_values).toEqual(["neighbors", "meltdown", 16])
    expect(meltdown.alias).toBe("meltdown swing")
  })

  test("changing a box the gnat hand switches to swat the flea", () => {
    const figure: DanceFigure = {
      move: "box the gnat",
      parameter_values: ["partners", false, true, 4],
      alias: "box the gnat",
    }
    const swatted = changeFigureParameter(figure, 2, false)
    expect(swatted.move).toBe("box the gnat")
    expect(swatted.alias).toBe("swat the flea")
  })

  test("checking box the gnat balance grows the beats", () => {
    const figure: DanceFigure = {
      move: "box the gnat",
      parameter_values: ["partners", false, true, 4],
      alias: "box the gnat",
    }
    expect(changeFigureParameter(figure, 1, true).parameter_values).toEqual([
      "partners",
      true,
      true,
      8,
    ])
  })

  test("changing chain's who adjusts the hand", () => {
    const figure: DanceFigure = {
      move: "chain",
      parameter_values: ["ladles", true, "across", 8],
      alias: "chain",
    }
    expect(
      changeFigureParameter(figure, 0, "gentlespoons").parameter_values
    ).toEqual(["gentlespoons", false, "across", 8])
  })

  test("picking an alias resets parameters to that alias's defaults", () => {
    const figure: DanceFigure = {
      move: "swing",
      parameter_values: ["neighbors", "none", 8],
      alias: "swing",
    }
    const meltdown = changeFigureMove(figure, "meltdown swing")
    expect(meltdown.move).toBe("swing")
    expect(meltdown.alias).toBe("meltdown swing")
    expect(meltdown.parameter_values).toEqual(["partners", "meltdown", 8])
  })

  test("serialization keeps only the stored figure fields", () => {
    const figures: DanceFigure[] = [
      {
        move: "swing",
        parameter_values: ["neighbors", "balance", 16],
        alias: "swing",
        note: "",
        progression: 1,
      },
    ]
    expect(serializeFigures(figures)).toEqual([
      {
        parameter_values: ["neighbors", "balance", 16],
        move: "swing",
        note: "",
        progression: 1,
      },
    ])
  })
})
