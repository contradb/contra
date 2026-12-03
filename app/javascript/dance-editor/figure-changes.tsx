import { heyLengthMeetTimes } from "libfigure/util"
import type { DanceFigure } from "./model"

// libfigure keeps `defined_events` module-private, so its `props.change`
// callbacks cannot be imported. These functions mirror those callbacks from
// app/javascript/libfigure/figure.js one-for-one so editing a parameter keeps
// the old editor's derived values (notably swing beats and box-the-gnat
// beats). Aliases are still recomputed by libfigure's own `alias()` in
// model.tsx.

type ChangeFn = (figure: DanceFigure, index: number) => void
type ParameterValues = any[]

function swapPartnersAndNeighbors(
  pvs: ParameterValues,
  index: number,
  who1: number,
  who2: number
) {
  const invert: Record<string, string> = {
    partners: "neighbors",
    neighbors: "partners",
  }
  if (index === who1 && (pvs[who2] === pvs[who1] || pvs[who2] === undefined)) {
    pvs[who2] = invert[pvs[who1]]
  } else if (
    index === who2 &&
    (pvs[who1] === pvs[who2] || pvs[who1] === undefined)
  ) {
    pvs[who1] = invert[pvs[who2]]
  }
}

function boxCirculateChange(figure: DanceFigure, index: number) {
  const pvs = figure.parameter_values
  const balIndex = 1
  const beatsIndex = 3
  if (index === balIndex) {
    pvs[beatsIndex] = pvs[balIndex] ? 8 : 4
  }
}

function boxTheGnatChange(figure: DanceFigure, index: number) {
  const pvs = figure.parameter_values
  const [, balance, , beats] = pvs
  const balanceIndex = 1
  const beatsIndex = 3
  if (balance && beats === 4 && index === balanceIndex) {
    pvs[beatsIndex] = 8
  } else if (!balance && beats == 8 && index === balanceIndex) {
    pvs[beatsIndex] = 4
  }
}

function chainChange(figure: DanceFigure, index: number) {
  const pvs = figure.parameter_values
  const whoIndex = 0
  const handIndex = 1
  if (index === whoIndex) {
    pvs[handIndex] = pvs[whoIndex] === "ladles"
  }
}

function crossTrailsChange(figure: DanceFigure, index: number) {
  const pvs = figure.parameter_values
  const who1 = 0
  const who2 = 3
  if (index === who1 && (pvs[who2] === pvs[who1] || pvs[who2] === undefined)) {
    const invert: Record<string, string> = {
      partners: "neighbors",
      neighbors: "partners",
    }
    pvs[who2] = invert[pvs[who1]]
  } else if (
    index === who2 &&
    (pvs[who1] == pvs[who2] || pvs[who1] === undefined)
  ) {
    const invert: Record<string, string> = {
      partners: "neighbors",
      neighbors: "partners",
    }
    pvs[who1] = invert[pvs[who2]]
  }
}

function upOrDownTheHallChange(figure: DanceFigure, index: number) {
  const pvs = figure.parameter_values
  const whoIndex = 0
  const movingIndex = 1
  if (index === whoIndex) {
    if (pvs[whoIndex] === "everyone") {
      pvs[movingIndex] = "all"
    } else if (pvs[movingIndex] === "all") {
      pvs[movingIndex] = "center"
    }
  } else if (index === movingIndex) {
    if (pvs[movingIndex] === "all") {
      pvs[whoIndex] = "everyone"
    } else if (pvs[whoIndex] === "everyone") {
      pvs[whoIndex] = "ones"
    }
  }
}

function figure8Change(figure: DanceFigure, index: number) {
  const pvs = figure.parameter_values
  const [subject, , lead, halfOrFull, beats] = pvs
  const subjectIndex = 0
  const leadIndex = 2
  const halfOrFullIndex = 3
  const beatsIndex = 4
  if (index === subjectIndex) {
    const notLedByOneOfTheOnes =
      ["first gentlespoon", "first ladle"].indexOf(lead) < 0
    const notLedByOneOfTheTwos =
      ["second gentlespoon", "second ladle"].indexOf(lead) < 0
    if ("ones" === subject && notLedByOneOfTheOnes) {
      pvs[leadIndex] = "first ladle"
    } else if ("twos" === subject && notLedByOneOfTheTwos) {
      pvs[leadIndex] = "second ladle"
    }
  } else if (index == halfOrFullIndex) {
    if (1.0 == halfOrFull && beats == 8) {
      pvs[beatsIndex] = 16
    } else if (0.5 == halfOrFull && beats == 16) {
      pvs[beatsIndex] = 8
    }
  }
}

function formALongWaveChange(figure: DanceFigure, index: number) {
  const pvs = figure.parameter_values
  const [, walkIn, walkOut, balance] = pvs
  const inIndex = 1
  const outIndex = 2
  const balIndex = 3
  const beatsIndex = 4
  const canonicalBeats = (walkIn || walkOut ? 4 : 0) + (balance ? 4 : 0)
  if (index === balIndex || index === inIndex || index === outIndex) {
    pvs[beatsIndex] = canonicalBeats
  }
}

function formAnOceanWaveChange(figure: DanceFigure, index: number) {
  const pvs = figure.parameter_values
  const passThroughIndex = 0
  const balIndex = 2
  const beatsIndex = 6
  if (index === balIndex) {
    pvs[beatsIndex] = Math.max(0, pvs[beatsIndex] + (pvs[balIndex] ? 4 : -4))
  } else if (index === passThroughIndex) {
    pvs[beatsIndex] = Math.max(
      0,
      pvs[beatsIndex] + (pvs[passThroughIndex] ? 4 : -4)
    )
  }
}

function giveAndTakeChange(figure: DanceFigure, index: number) {
  const pvs = figure.parameter_values
  const [, , give, beats] = pvs
  const giveIndex = 2
  const beatsIndex = 3
  if (give && beats === 4 && index === giveIndex) {
    pvs[beatsIndex] = 8
  } else if (!give && beats === 8 && index === giveIndex) {
    pvs[beatsIndex] = 4
  }
}

function heyChange(figure: DanceFigure, index: number) {
  const pvs = figure.parameter_values
  const heyLengthIndex = 3
  const beatsIndex = 9
  const heyLength = pvs[heyLengthIndex]
  if (heyLengthIndex === index) {
    pvs[beatsIndex] = heyLengthMeetTimes(heyLength) * 8
  }
}

function longLinesChange(figure: DanceFigure, index: number) {
  const pvs = figure.parameter_values
  const backIndex = 0
  const beatsIndex = 1
  if (index === backIndex) {
    pvs[beatsIndex] = pvs[backIndex] ? 8 : 4
  }
}

function pullByDancersChange(figure: DanceFigure, index: number) {
  const pvs = figure.parameter_values
  const [, balance, , beats] = pvs
  const balanceIndex = 1
  const beatsIndex = 3
  if (balance && beats === 2 && index === balanceIndex) {
    pvs[beatsIndex] = 8
  } else if (!balance && index === balanceIndex) {
    pvs[beatsIndex] = 2
  }
}

function pullByDirectionChange(figure: DanceFigure, index: number) {
  const pvs = figure.parameter_values
  const [balance, , , beats] = pvs
  const balanceIndex = 0
  const beatsIndex = 3
  if (balance && beats === 2 && index === balanceIndex) {
    pvs[beatsIndex] = 8
  } else if (!balance && index === balanceIndex) {
    pvs[beatsIndex] = 2
  }
}

function roryOMoreChange(figure: DanceFigure, index: number) {
  const pvs = figure.parameter_values
  const balIndex = 1
  const beatsIndex = 3
  if (index === balIndex) {
    pvs[beatsIndex] = pvs[balIndex] ? 8 : 4
  }
}

function sliceChange(figure: DanceFigure, index: number) {
  const pvs = figure.parameter_values
  const [, , returnValue, beats] = pvs
  const returnIndex = 2
  const beatsIndex = 3
  if (index === returnIndex) {
    const none = returnValue === "none"
    if (none && beats === 8) {
      pvs[beatsIndex] = 4
    } else if (!none && beats === 4) {
      pvs[beatsIndex] = 8
    }
  }
}

function squareThroughExpectedBeats(pvs: ParameterValues) {
  const balanceIndex = 2
  const angleIndex = 4
  const angle = pvs[angleIndex]
  const places: any = "*" === angle ? "*" : angle / 90
  if ([2, 3, 4, "*"].indexOf(places) < 0) {
    throw new Error("unexpected number of places to squareThroughExpectedBeats")
  }
  const balanceBeats = ((places + 1) >> 1) * 4 * pvs[balanceIndex]
  const pullByBeats = places * 2
  return balanceBeats + pullByBeats
}

function squareThroughChange(figure: DanceFigure, index: number) {
  squareThroughChangeSubjects(figure, index)
  squareThroughChangeBeats(figure, index)
}

function squareThroughChangeSubjects(figure: DanceFigure, index: number) {
  swapPartnersAndNeighbors(figure.parameter_values, index, 0, 1)
}

function squareThroughChangeBeats(figure: DanceFigure, index: number) {
  const beatsIndex = 5
  const pvs = figure.parameter_values
  const balanceIndex = 2
  const angleIndex = 4
  const changedBalanceOrPlaces = index === balanceIndex || index === angleIndex
  if (changedBalanceOrPlaces) {
    pvs[beatsIndex] = squareThroughExpectedBeats(pvs)
  }
}

function swingChange(figure: DanceFigure, index: number) {
  const pvs = figure.parameter_values
  const [, prefix, beats] = pvs
  const prefixIndex = 1
  const beatsIndex = 2
  if (prefix !== "none" && index === prefixIndex && beats <= 8) {
    pvs[beatsIndex] = 16
  }
}

const CHANGES: Record<string, ChangeFn> = {
  "box circulate": boxCirculateChange,
  "box the gnat": boxTheGnatChange,
  chain: chainChange,
  "cross trails": crossTrailsChange,
  "down the hall": upOrDownTheHallChange,
  "up the hall": upOrDownTheHallChange,
  "figure 8": figure8Change,
  "form a long wave": formALongWaveChange,
  "form an ocean wave": formAnOceanWaveChange,
  "give & take": giveAndTakeChange,
  hey: heyChange,
  "long lines": longLinesChange,
  "pull by dancers": pullByDancersChange,
  "pull by direction": pullByDirectionChange,
  "Rory O'More": roryOMoreChange,
  slice: sliceChange,
  "square through": squareThroughChange,
  swing: swingChange,
}

export function applyFigureChange(figure: DanceFigure, index: number) {
  const change = figure.move ? CHANGES[figure.move] : undefined
  change?.(figure, index)
}
