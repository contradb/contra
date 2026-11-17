import {
  type Dialect,
  type Figure,
  dialectForFigures, figureBeats, figureToHtml, lingoLineWords, stringInDialect } from "@/libfigure";
import { type Dance, figuresOf } from "@/lib/dances";
import { renderMarkdownHtmlOk } from "@/lib/markdown";

const PART_LABELS: Record<number, string> = { 0: "A1", 16: "A2", 32: "B1", 48: "B2" };

type Row = { figure: Figure; beats: number; label?: string; half: "a1b1" | "a2b2" };

/**
 * The figures as table rows, with the row that starts each 16-beat part
 * labelled. A part can open with zero-beat figures; only the first of them
 * gets the label.
 */
function partRows(figures: Figure[]): Row[] {
  const rows: Row[] = [];
  let beatsSoFar = 0;
  let labelPrinted = false;
  for (const figure of figures) {
    const beats = figureBeats(figure);
    rows.push({
      figure,
      beats,
      label: labelPrinted ? undefined : PART_LABELS[beatsSoFar],
      half: beatsSoFar % 32 < 16 ? "a1b1" : "a2b2",
    });
    beatsSoFar += beats;
    labelPrinted = beats === 0;
  }
  return rows;
}

/** Free text in the reader's dialect, with its dance terms marked up, as HTML. */
function textHtml(text: string, dialect: Dialect): string {
  return renderMarkdownHtmlOk(lingoLineWords(stringInDialect(text, dialect), dialect).toMarkdown());
}

/** A dance as a caller reads it: formation, preamble, figures by the beat, notes. */
export function DanceBody({ dance, dialect }: { dance: Dance; dialect: Dialect }) {
  const figures = figuresOf(dance);
  const figureDialect = dialectForFigures(dialect, figures);

  const rows = partRows(figures);

  return (
    <>
      <p className="dance-show-formation">formation: {dance.startType} </p>

      <div className="dance-show-preamble" dangerouslySetInnerHTML={{ __html: textHtml(dance.preamble, dialect) }} />

      <table className="table table-bordered table-condensed contra-table-nonfluid">
        <tbody>
          {rows.map((row, index) => (
            <tr key={index} className={`${row.half} ${row.beats >= 16 ? "dance-show-long-figure" : ""}`}>
              <td>{row.label}</td>
              <td className="dance-show-beats">{row.beats}</td>
              <td>
                <div
                  className="show-figure"
                  dangerouslySetInnerHTML={{ __html: figureToHtml(row.figure, figureDialect) }}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="dance-show-notes" dangerouslySetInnerHTML={{ __html: textHtml(dance.notes, dialect) }} />
    </>
  );
}
