import { describe, expect, test } from "vitest";
import { defaultDialect, testDialect } from "@/libfigure";
import { coappearingTable, followingTable, moveTable, precedingTable } from "./move-tables";

const figure = (move: string, ...parameter_values: unknown[]) => ({ move, parameter_values });
const swing = figure("swing", "partners", "none", 8);
const circle = figure("circle", true, 270, 8);
const chain = figure("chain", "ladles", true, "across", 8);
const boxTheGnat = figure("box the gnat", "neighbors", true, true, 8);
const allemande = figure("allemande", "ladles", true, 540, 8);
const seeSaw = figure("do si do", "neighbors", false, 360, 8); // left shoulder: goes by "see saw"

const dance = (id: number, ...figures: object[]) => ({ id, title: `dance ${id}`, figures });
const one = dance(1, boxTheGnat, allemande, swing, circle);
const two = dance(2, chain, swing, circle);
const ids = (table: Map<string, { id: number }[]>) =>
  Object.fromEntries([...table].map(([move, dances]) => [move, dances.map((d) => d.id)]));

describe("moveTable", () => {
  test("no dances, no moves", () => {
    expect(moveTable([], defaultDialect).size).toBe(0);
  });

  test("maps each move to the dances containing it, once each", () => {
    const twice = dance(3, swing, circle, swing);
    expect(ids(moveTable([one, two, twice], defaultDialect))).toEqual({
      allemande: [1],
      "box the gnat": [1],
      chain: [2],
      circle: [1, 2, 3],
      swing: [1, 2, 3],
    });
  });

  test("figures go by their most specific name, and empty figures are skipped", () => {
    expect([...moveTable([dance(4, seeSaw, {})], defaultDialect).keys()]).toEqual(["see saw"]);
  });

  test("moves are ordered by what the dialect calls them", () => {
    // the test dialect calls an allemande an "almond" and a gyre a "darcy"
    const table = moveTable([dance(5, figure("gyre", "partners", true, 360, 8), allemande, chain)], testDialect);
    expect([...table.keys()]).toEqual(["allemande", "chain", "gyre"]);
    const reversed = moveTable([dance(5, chain, allemande)], { moves: { allemande: "zebra" }, dancers: {} });
    expect([...reversed.keys()]).toEqual(["chain", "allemande"]);
  });
});

describe("followingTable", () => {
  test("lists what comes right after a move", () => {
    expect(ids(followingTable([one, two], "swing", defaultDialect))).toEqual({ circle: [1, 2] });
  });

  test("wraps around: a dance's first figure follows its last", () => {
    expect(ids(followingTable([one, two], "circle", defaultDialect))).toEqual({ "box the gnat": [1], chain: [2] });
  });
});

describe("precedingTable", () => {
  test("lists what comes right before a move", () => {
    expect(ids(precedingTable([one, two], "swing", defaultDialect))).toEqual({ allemande: [1], chain: [2] });
  });

  test("wraps around: a dance's last figure precedes its first", () => {
    expect(ids(precedingTable([one], "box the gnat", defaultDialect))).toEqual({ circle: [1] });
  });
});

describe("coappearingTable", () => {
  test("lists the other moves of dances that contain a move", () => {
    expect(ids(coappearingTable([one, two], "chain", defaultDialect))).toEqual({ circle: [2], swing: [2] });
    expect(coappearingTable([one], "chain", defaultDialect).size).toBe(0);
  });
});
