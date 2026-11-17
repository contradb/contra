// @vitest-environment jsdom
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { defaultDialect } from "@/libfigure";
import { FigureEditor } from "./figure-editor";

const dialect = { ...defaultDialect, text_in_dialect: true };

function figuresJson(container: HTMLElement): unknown[] {
  const field = container.querySelector<HTMLInputElement>("input[name='dance[figures_json]']");
  return JSON.parse(field!.value);
}

describe("FigureEditor", () => {
  it("draws an open figure without React complaining (duplicate keys, say)", () => {
    const complaint = vi.spyOn(console, "error").mockImplementation(() => {});
    const { container } = render(<FigureEditor figures={[]} dialect={dialect} />);
    fireEvent.click(container.querySelector("#figure-0")!);
    expect(container.querySelector("#move-0")).toBeInTheDocument();
    expect(complaint).not.toHaveBeenCalled();
    complaint.mockRestore();
  });

  it("shows a new dance as eight stand-stills, the last a progression", () => {
    const { container } = render(<FigureEditor figures={[]} dialect={dialect} />);
    expect(container.querySelectorAll(".figure-view")).toHaveLength(8);
    expect(container.querySelector("#figure-7")?.textContent).toContain("⁋");
    expect(screen.getByRole("button", { name: /delete the open figure/i })).toBeDisabled();
  });

  it("labels the parts of the dance", () => {
    const { container } = render(<FigureEditor figures={[]} dialect={dialect} />);
    const labels = [...container.querySelectorAll("td.a1b2")].map((td) => td.textContent?.trim());
    expect(labels).toEqual(["A1", "", "A2", "", "B1", "", "B2", ""]);
  });

  it("opens a figure when clicked, and closes it when clicked again", () => {
    const { container } = render(<FigureEditor figures={[]} dialect={dialect} />);
    fireEvent.click(container.querySelector("#figure-2")!);
    expect(container.querySelector("#move-2")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /delete the open figure/i })).toBeEnabled();
    fireEvent.click(container.querySelector("#figure-2")!);
    expect(container.querySelector("#move-2")).not.toBeInTheDocument();
  });

  it("changing a move and its parameters shows in the figure and in the submitted JSON", () => {
    const { container } = render(<FigureEditor figures={[{ move: "stand still", parameter_values: [8] }]} dialect={dialect} />);
    fireEvent.click(container.querySelector("#figure-0")!);
    fireEvent.change(container.querySelector("#move-0")!, { target: { value: "swing" } });
    expect(container.querySelector("#figure-0")?.textContent).toContain("swing");
    fireEvent.click(screen.getByLabelText("balance"));
    fireEvent.change(screen.getByLabelText("note"), { target: { value: "with gusto" } });
    expect(figuresJson(container)).toEqual([
      { move: "swing", alias: "swing", parameter_values: ["partners", "balance", 16], note: "with gusto" },
    ]);
  });

  it("the figure menu can add and remove a progression", () => {
    const { container } = render(<FigureEditor figures={[]} dialect={dialect} />);
    const menu = () => within(container.querySelector("#figure-menu-3")!.parentElement!);
    fireEvent.click(container.querySelector("#figure-menu-3")!);
    fireEvent.click(menu().getByText(/Add ⁋rogression/));
    expect(container.querySelector("#figure-3")?.textContent).toContain("⁋");
    expect(menu().getByText(/Remove ⁋rogression/)).toBeInTheDocument();
  });

  it("the Add button puts a figure at the beginning when none is open", () => {
    const { container } = render(
      <FigureEditor figures={[{ move: "swing", parameter_values: ["partners", "none", 8] }]} dialect={dialect} />,
    );
    fireEvent.click(screen.getByRole("button", { name: /add a new figure/i }));
    expect(container.querySelector("#figure-0")?.textContent).toContain("stand still");
    expect(container.querySelector("#figure-1")?.textContent).toContain("swing");
    expect(container.querySelector("#move-0")).toBeInTheDocument();
  });
});
