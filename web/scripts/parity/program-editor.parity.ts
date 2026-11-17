// Puts every program in the database through the program editor's form logic:
// the rows as the form would submit them must read back as the rows stored,
// minus rows with neither a dance nor text.
//
//   PROGRAM_EDITOR=1 DATABASE_URL=... npm run parity -- program-editor
import pg from "pg";
import { expect, test } from "vitest";
import { programFormValues } from "@/lib/program-edit";

test.skipIf(!process.env.PROGRAM_EDITOR)("every program goes through the editor", async () => {
  const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  const programs = (await client.query<{ id: number; title: string }>("select id, title from programs order by id")).rows;
  const activities = (
    await client.query<{ program_id: number; text: string | null; dance_id: number | null }>(
      'select program_id, text, dance_id from activities order by program_id, "index"',
    )
  ).rows;
  await client.end();

  const byProgram = Map.groupBy(activities, (activity) => activity.program_id);
  let rows = 0;
  let blank = 0;
  for (const program of programs) {
    const stored = byProgram.get(program.id) ?? [];
    // what the form submits: every row has a text field and a dance_id field
    const form = new FormData();
    form.set("program[title]", program.title);
    stored.forEach((activity, i) => {
      form.set(`program[activities_attributes][${i}][text]`, activity.text ?? "");
      form.set(`program[activities_attributes][${i}][dance_id]`, activity.dance_id === null ? "" : String(activity.dance_id));
    });
    const expected = stored
      .map((activity) => ({ text: activity.text ?? "", danceId: activity.dance_id }))
      .filter((row) => row.danceId !== null || row.text.trim() !== "");
    rows += stored.length;
    blank += stored.length - expected.length;
    expect(programFormValues(form), `program ${program.id}`).toEqual({ title: program.title, activities: expected });
  }
  console.log(`${programs.length} programs, ${rows} rows, ${blank} blank rows dropped`);
});
