// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { roleSubstitutions, ROLE_PRESETS, type IdiomRecord } from "@/lib/dialect-editor";

// A stand-in for the server: the idioms it has, and the calls made on it.
let stored: IdiomRecord[] = [];
let nextId = 100;
const calls: string[] = [];
let failNext = false;

function maybeFail() {
  if (failNext) {
    failNext = false;
    return true;
  }
  return false;
}

vi.mock("./actions", () => ({
  setRoles: async (names: Parameters<typeof roleSubstitutions>[0]) => {
    calls.push(`setRoles ${names.ladle}`);
    for (const [term, substitution] of Object.entries(roleSubstitutions(names))) {
      const existing = stored.find((i) => i.term === term);
      if (existing) existing.substitution = substitution;
      else stored.push({ id: nextId++, term, substitution });
    }
    return { ok: true, idioms: stored.map((i) => ({ ...i })) };
  },
  restoreRoles: async () => {
    calls.push("restoreRoles");
    stored = stored.filter((i) => !i.term.includes("ladle") && !i.term.includes("gentlespoon"));
    return { ok: true, idioms: stored.map((i) => ({ ...i })) };
  },
  setGyre: async (substitution: string) => {
    calls.push(`setGyre ${substitution}`);
    stored = [...stored.filter((i) => i.term !== "gyre"), { id: nextId++, term: "gyre", substitution }];
    return { ok: true, idioms: stored.map((i) => ({ ...i })) };
  },
  restoreDefaultDialect: async () => {
    calls.push("restoreDefaultDialect");
    stored = [];
    return { ok: true, idioms: [] };
  },
  saveIdiom: async (id: number | null, term: string, substitution: string) => {
    calls.push(`saveIdiom ${id} ${term} ${substitution}`);
    if (maybeFail()) return { ok: false };
    const idiom = { id: id ?? nextId++, term, substitution };
    stored = [...stored.filter((i) => i.id !== idiom.id), idiom];
    return { ok: true, idiom };
  },
  deleteIdiom: async (id: number) => {
    calls.push(`deleteIdiom ${id}`);
    if (maybeFail()) return { ok: false };
    stored = stored.filter((i) => i.id !== id);
    return { ok: true };
  },
}));

const { DialectEditor } = await import("./dialect-editor");

let consoleError: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  stored = [];
  nextId = 100;
  calls.length = 0;
  failNext = false;
  consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  expect(consoleError).not.toHaveBeenCalled(); // no React warnings
  consoleError.mockRestore();
  vi.restoreAllMocks();
});

function renderEditor(idioms: IdiomRecord[] = []) {
  stored = idioms.map((i) => ({ ...i }));
  return render(<DialectEditor initialIdioms={idioms} />);
}

const larksAndRobins = (): IdiomRecord[] =>
  Object.entries(roleSubstitutions(ROLE_PRESETS.find((p) => p.id === "larks-robins")!.names)).map(([term, substitution], i) => ({
    id: i + 1,
    term,
    substitution,
  }));

const radio = (id: string) => document.getElementById(id) as HTMLInputElement;
const showAdvanced = () => fireEvent.click(screen.getByRole("button", { name: "show..." }));
const field = (term: string) => document.getElementById(`${term.replace(/ /g, "-")}-substitution`) as HTMLInputElement;
const type = (el: HTMLElement, value: string) => fireEvent.change(el, { target: { value } });
const append = (el: HTMLInputElement, more: string) => type(el, el.value + more);
const leave = (el: HTMLElement) => fireEvent.blur(el);
const choose = (menu: Element | null, term: string) => fireEvent.change(menu as HTMLSelectElement, { target: { value: term } });
const checkedRadios = () => [...document.querySelectorAll<HTMLInputElement>("input[name=roles]")].filter((r) => r.checked).map((r) => r.id);

describe("role radio buttons", () => {
  it("light gentlespoons & ladles when nothing is renamed", () => {
    renderEditor();
    expect(checkedRadios()).toEqual(["gentlespoons-ladles"]);
  });

  it("light the preset the user's idioms match", () => {
    renderEditor(larksAndRobins());
    expect(checkedRadios()).toEqual(["larks-robins"]);
  });

  it("light nothing for unusual idioms", () => {
    renderEditor([{ id: 1, term: "ladle", substitution: "ladle chicken" }]);
    expect(checkedRadios()).toEqual([]);
  });

  it("set the roles on the server and show the new idioms", async () => {
    renderEditor();
    showAdvanced();
    fireEvent.click(radio("gents-ladies"));
    await waitFor(() => expect(field("first ladle").value).toBe("first lady"));
    expect(calls).toEqual(["setRoles lady"]);
    expect(field("gentlespoons").value).toBe("gents");
    expect(checkedRadios()).toEqual(["gents-ladies"]);
  });

  it("clear the roles, and only the roles", async () => {
    renderEditor([...larksAndRobins(), { id: 50, term: "swing", substitution: "swong" }]);
    showAdvanced();
    fireEvent.click(radio("gentlespoons-ladles"));
    await waitFor(() => expect(field("ladle")).toBeNull());
    expect(field("swing").value).toBe("swong");
    expect(checkedRadios()).toEqual(["gentlespoons-ladles"]);
  });

  it("unlight and relight as the advanced editors change", async () => {
    renderEditor(larksAndRobins());
    showAdvanced();
    type(field("ladle"), "crow");
    expect(checkedRadios()).toEqual(["larks-robins"]); // not until it's saved
    leave(field("ladle"));
    await waitFor(() => expect(checkedRadios()).toEqual([]));
    type(field("ladle"), "robin");
    leave(field("ladle"));
    await waitFor(() => expect(checkedRadios()).toEqual(["larks-robins"]));
  });
});

describe("advanced section", () => {
  it("is hidden until asked for", () => {
    renderEditor([{ id: 1, term: "slice", substitution: "yearn" }]);
    const toggle = screen.getByRole("button", { name: "show..." });
    expect(toggle.className).not.toContain("btn-primary");
    expect(field("slice")).toBeNull();
    fireEvent.click(toggle);
    expect(toggle.className).toContain("btn-primary");
    expect(field("slice").value).toBe("yearn");
  });

  it("adds an idiom from the menu, saves it when edited, and resets the menu", async () => {
    const { container } = renderEditor();
    showAdvanced();
    const menu = container.querySelector(".new-move-idiom") as HTMLSelectElement;
    choose(menu, "swing");
    expect(menu.value).toBe("");
    expect(field("swing").value).toBe("swing");
    expect(calls).toEqual([]); // nothing to save yet

    type(field("swing"), "swong");
    leave(field("swing"));
    await waitFor(() => expect(within(field("swing").parentElement!).getByLabelText("saved")).toBeTruthy());
    expect(calls).toEqual(["saveIdiom null swing swong"]);
    expect(stored).toEqual([{ id: 100, term: "swing", substitution: "swong" }]);

    // now it's an update
    append(field("swing"), "y");
    leave(field("swing"));
    await waitFor(() => expect(calls).toContain("saveIdiom 100 swing swongy"));
  });

  it("adds dancers from the other menu", async () => {
    const { container } = renderEditor();
    showAdvanced();
    choose(container.querySelector(".new-dancers-idiom"), "neighbors");
    expect(field("neighbors").value).toBe("neighbors");
  });

  it("doesn't save when a field is left alone", async () => {
    renderEditor([{ id: 1, term: "gate", substitution: "flip" }]);
    showAdvanced();
    fireEvent.focus(field("gate"));
    leave(field("gate"));
    expect(calls).toEqual([]);
  });

  it("shows unsaved edits, and escape undoes them", async () => {
    renderEditor([{ id: 1, term: "gate", substitution: "flip" }]);
    showAdvanced();
    append(field("gate"), "x");
    expect(within(field("gate").parentElement!).getByLabelText("unsaved")).toBeTruthy();
    fireEvent.keyUp(field("gate"), { key: "Escape" });
    expect(field("gate").value).toBe("flip");
    expect(within(field("gate").parentElement!).getByLabelText("saved")).toBeTruthy();
  });

  it("shows when saving failed, and tries again on the next blur", async () => {
    renderEditor([{ id: 1, term: "gate", substitution: "flip" }]);
    showAdvanced();
    failNext = true;
    append(field("gate"), "x");
    leave(field("gate"));
    await waitFor(() => expect(within(field("gate").parentElement!).getByLabelText("error saving")).toBeTruthy());
    expect(stored[0].substitution).toBe("flip");

    leave(field("gate"));
    await waitFor(() => expect(within(field("gate").parentElement!).getByLabelText("saved")).toBeTruthy());
    expect(stored[0].substitution).toBe("flipx");
  });

  it("won't offer terms that are already in use", async () => {
    const { container } = renderEditor([{ id: 1, term: "gate", substitution: "flip" }]);
    showAdvanced();
    expect(container.querySelector("option[value=gate]")!.hasAttribute("disabled")).toBe(true);
    expect(container.querySelector("option[value=swing]")!.hasAttribute("disabled")).toBe(false);
    choose(container.querySelector(".new-move-idiom"), "swing");
    expect(container.querySelector("option[value=swing]")!.hasAttribute("disabled")).toBe(true);
  });

  describe("[x]", () => {
    it("forgets a new idiom without bothering the server", async () => {
      const { container } = renderEditor();
      showAdvanced();
      choose(container.querySelector(".new-move-idiom"), "gate");
      fireEvent.click(document.getElementById("delete-gate")!);
      expect(field("gate")).toBeNull();
      expect(calls).toEqual([]);
      expect(container.querySelector("option[value=gate]")!.hasAttribute("disabled")).toBe(false);
    });

    it("deletes a saved idiom", async () => {
      const { container } = renderEditor([{ id: 7, term: "gate", substitution: "flip" }]);
      showAdvanced();
      fireEvent.click(document.getElementById("delete-gate")!);
      await waitFor(() => expect(field("gate")).toBeNull());
      expect(calls).toEqual(["deleteIdiom 7"]);
      expect(container.querySelector("option[value=gate]")!.hasAttribute("disabled")).toBe(false);
    });

    it("keeps the idiom and says so when the delete fails", async () => {
      renderEditor([{ id: 7, term: "gate", substitution: "flip" }]);
      showAdvanced();
      failNext = true;
      fireEvent.click(document.getElementById("delete-gate")!);
      await waitFor(() => expect(within(field("gate").parentElement!).getByLabelText("error deleting")).toBeTruthy());
    });
  });

  describe("Restore Default Dialect", () => {
    it("does nothing if the user thinks better of it", () => {
      vi.spyOn(window, "confirm").mockReturnValue(false);
      renderEditor([{ id: 1, term: "gate", substitution: "flip" }]);
      showAdvanced();
      fireEvent.click(screen.getByRole("button", { name: /Restore Default Dialect/ }));
      expect(calls).toEqual([]);
      expect(field("gate")).not.toBeNull();
    });

    it("deletes everything once the user agrees", async () => {
      vi.spyOn(window, "confirm").mockReturnValue(true);
      renderEditor(larksAndRobins());
      showAdvanced();
      fireEvent.click(screen.getByRole("button", { name: /Restore Default Dialect/ }));
      await waitFor(() => expect(field("ladle")).toBeNull());
      expect(screen.getByText("Default dialect restored.")).toBeTruthy();
      expect(checkedRadios()).toEqual(["gentlespoons-ladles"]);
    });
  });
});

describe("gyre", () => {
  it("shows what gyre is called now", () => {
    renderEditor([{ id: 1, term: "gyre", substitution: "gazey" }]);
    expect(screen.getByText(/currently using:/).textContent).toBe("currently using: gazey");
  });

  it("is changed in a dialog", async () => {
    renderEditor();
    expect(screen.getByText(/currently using:/).textContent).toBe("currently using: gyre");
    expect(screen.queryByText(/Substitute for/)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "substitute..." }));
    expect(screen.getByText(/Substitute for/)).toBeTruthy();
    type(screen.getByLabelText("Substitution"), "gazey");
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(screen.getByText(/currently using:/).textContent).toBe("currently using: gazey"));
    expect(screen.queryByText(/Substitute for/)).toBeNull();
    expect(calls).toEqual(["setGyre gazey"]);
  });

  it("can be closed without saving", async () => {
    renderEditor();
    fireEvent.click(screen.getByRole("button", { name: "substitute..." }));
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByText(/Substitute for/)).toBeNull();
    expect(calls).toEqual([]);
  });
});

describe("many-to-one warning", () => {
  it("shows only when terms share a substitution", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    renderEditor([{ id: 1, term: "gentlespoons", substitution: "ladles" }]);
    expect(screen.getByRole("heading", { name: "Slow Down, Velociraptor!" })).toBeTruthy();
    expect(screen.getByText("ladles → ladles")).toBeTruthy();
    expect(screen.getByText("gentlespoons → ladles")).toBeTruthy();

    fireEvent.click(radio("larks-ravens"));
    await waitFor(() => expect(screen.queryByText("Slow Down, Velociraptor!")).toBeNull());

    fireEvent.click(screen.getByRole("button", { name: "substitute..." }));
    type(screen.getByLabelText("Substitution"), "ravens");
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(screen.getByText("gyre → ravens")).toBeTruthy());
    expect(screen.getByText("ladles → ravens")).toBeTruthy();
  });
});
