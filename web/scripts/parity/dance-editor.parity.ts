// Puts every dance in the database through the dance editor's logic, to see
// that none of them trips it up (every figure opened, every parameter drawn),
// and that opening a dance and saving it without changes would leave it
// exactly as it was.
//
//   DANCE_EDITOR=1 DATABASE_URL=... npm run parity -- dance-editor
import { renderToStaticMarkup } from "react-dom/server";
import pg from "pg";
import { expect, test } from "vitest";
import { ParameterChooser } from "@/app/dances/editor/choosers";
import { initialFigureEditorState, toggleSelected } from "@/app/dances/editor/figure-state";
import { sanitizeFiguresJson } from "@/lib/dance-edit";
import { defaultDialect, parameters } from "@/libfigure";

test.skipIf(!process.env.DANCE_EDITOR)("every dance goes through the editor", async () => {
  const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  const { rows } = await client.query<{ id: number; figures_json: string }>("select id, figures_json from dances order by id");
  await client.end();

  const problems: string[] = [];
  let figuresSeen = 0;
  for (const { id, figures_json } of rows) {
    try {
      const figures = JSON.parse(figures_json);
      if (figures.length === 0) continue; // the editor starts those off with a skeleton
      const state = initialFigureEditorState(figures);
      const roundTrip = sanitizeFiguresJson(JSON.stringify(state.figures));
      expect(roundTrip).toEqual(figures);
      figures.forEach((figure: { move?: string }, index: number) => {
        figuresSeen++;
        const open = toggleSelected(state, index).figures[index];
        parameters(open.move as string).forEach((parameter, i) => {
          renderToStaticMarkup(
            ParameterChooser({
              name: parameter.ui.name,
              value: open.parameter_values?.[i],
              onChange: () => {},
              move: open.move as string,
              dialect: defaultDialect,
              groupName: "g",
            }),
          );
        });
      });
    } catch (error) {
      problems.push(`dance ${id}: ${String(error).split("\n")[0]}`);
    }
  }
  console.log(`${rows.length} dances, ${figuresSeen} figures`);
  expect(problems.slice(0, 20)).toEqual([]);
});
