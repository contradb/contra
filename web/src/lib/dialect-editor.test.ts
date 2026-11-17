import { describe, expect, it } from "vitest";
import {
  ROLE_PRESETS,
  ROLE_TERMS,
  checkedRolePreset,
  dialectOfIdioms,
  gyreSubstitutionToShow,
  idiomKind,
  overloadedSubstitutions,
  roleSubstitutions,
  substitutionFieldId,
} from "./dialect-editor";

const preset = (id: string) => {
  const found = ROLE_PRESETS.find((p) => p.id === id);
  if (!found) throw new Error(`no preset ${id}`);
  return Object.entries(roleSubstitutions(found.names)).map(([term, substitution]) => ({ term, substitution }));
};

describe("idiomKind", () => {
  it("tells moves from dancers, and rejects the rest", () => {
    expect(idiomKind("swing")).toBe("move");
    expect(idiomKind("neighbors")).toBe("dancers");
    expect(idiomKind("ladle")).toBe("dancers");
    expect(idiomKind("flibbertigibbet")).toBeNull();
  });
});

describe("substitutionFieldId", () => {
  it("slugs the term", () => {
    expect(substitutionFieldId("first ladle")).toBe("first-ladle-substitution");
    expect(substitutionFieldId("gyre")).toBe("gyre-substitution");
  });
});

describe("roleSubstitutions", () => {
  it("sets all eight role terms", () => {
    expect(ROLE_TERMS).toHaveLength(8);
    expect(preset("larks-robins")).toContainEqual({ term: "second ladle", substitution: "second robin" });
    expect(preset("larks-robins")).toContainEqual({ term: "gentlespoons", substitution: "larks" });
  });
});

describe("checkedRolePreset", () => {
  it("is gentlespoons & ladles when no role is renamed", () => {
    expect(checkedRolePreset([])).toBe("gentlespoons-ladles");
    expect(checkedRolePreset([{ term: "swing", substitution: "swong" }])).toBe("gentlespoons-ladles");
  });

  it.each(ROLE_PRESETS.map((p) => p.id))("recognizes %s", (id) => {
    expect(checkedRolePreset(preset(id))).toBe(id);
  });

  it("is nothing when the roles are renamed in an unusual way", () => {
    expect(checkedRolePreset([{ term: "ladle", substitution: "ladle chicken" }])).toBeNull();
  });

  it("is nothing when a preset is only partly there", () => {
    expect(checkedRolePreset(preset("men-women").slice(1))).toBeNull();
  });

  it("is nothing when one term of a preset is changed", () => {
    const idioms = preset("larks-robins").map((i) => (i.term === "ladle" ? { ...i, substitution: "crow" } : i));
    expect(checkedRolePreset(idioms)).toBeNull();
  });

  it("is lit again when the odd term is put right", () => {
    const idioms = preset("larks-robins").map((i) => (i.term === "ladle" ? { ...i, substitution: "robin" } : i));
    expect(checkedRolePreset(idioms)).toBe("larks-robins");
  });
});

describe("dialectOfIdioms", () => {
  it("sorts idioms into moves and dancers, and drops unknown terms", () => {
    expect(
      dialectOfIdioms([
        { term: "swing", substitution: "swong" },
        { term: "ladles", substitution: "ravens" },
        { term: "old-forgotten-term", substitution: "x" },
      ]),
    ).toEqual({ moves: { swing: "swong" }, dancers: { ladles: "ravens" } });
  });
});

describe("overloadedSubstitutions", () => {
  it("is empty for a one-to-one dialect", () => {
    expect(overloadedSubstitutions(preset("larks-ravens"))).toEqual([]);
  });

  it("lists the terms that share a substitution", () => {
    expect(overloadedSubstitutions([{ term: "gentlespoons", substitution: "ladles" }])).toEqual([
      { term: "ladles", substitution: "ladles" },
      { term: "gentlespoons", substitution: "ladles" },
    ]);
  });

  it("includes terms that share a substitution with an unchanged one", () => {
    const idioms = [...preset("larks-ravens"), { term: "gyre", substitution: "ravens" }];
    expect(overloadedSubstitutions(idioms)).toEqual([
      { term: "gyre", substitution: "ravens" },
      { term: "ladles", substitution: "ravens" },
    ]);
  });
});

describe("gyreSubstitutionToShow", () => {
  it("is gyre unless gyre has a substitution", () => {
    expect(gyreSubstitutionToShow([])).toBe("gyre");
    expect(gyreSubstitutionToShow([{ term: "gyre", substitution: "  " }])).toBe("gyre");
    expect(gyreSubstitutionToShow([{ term: "gyre", substitution: "gazey" }])).toBe("gazey");
  });
});
