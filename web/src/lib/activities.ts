// The rows of a program as the program editor works on them: each a dance
// and/or some text, which can be ticked, and moved about as a group. Pure
// functions over immutable lists, so they can be tested without a browser.

export type EditActivity = {
  /** identifies the row to React and to drag and drop; never reused in an editor */
  key: number;
  text: string;
  danceId: number | null;
  checked: boolean;
};

export const checkedCount = (rows: EditActivity[]): number => rows.filter((row) => row.checked).length;

export const selectAll = (rows: EditActivity[]): EditActivity[] => rows.map((row) => ({ ...row, checked: true }));

export const deselectAll = (rows: EditActivity[]): EditActivity[] => rows.map((row) => ({ ...row, checked: false }));

/** Add a blank row at the end, and tick only it. */
export function addRow(rows: EditActivity[], key: number): EditActivity[] {
  return [...rows.map((row) => ({ ...row, checked: false })), { key, text: "", danceId: null, checked: true }];
}

export const deleteChecked = (rows: EditActivity[]): EditActivity[] => rows.filter((row) => !row.checked);

export const moveCheckedToTop = (rows: EditActivity[]): EditActivity[] => [
  ...rows.filter((row) => row.checked),
  ...rows.filter((row) => !row.checked),
];

export const moveCheckedToBottom = (rows: EditActivity[]): EditActivity[] => [
  ...rows.filter((row) => !row.checked),
  ...rows.filter((row) => row.checked),
];

/**
 * Move the ticked rows up past the unticked ones, keeping them in order. Each
 * ticked row sorts as if it were `n` places above where the last unticked
 * row before it sits. Moving by a whole number would tie with the unticked
 * rows it lands beside, so callers use a fraction (1.5 moves up one row).
 */
export function moveCheckedUp(rows: EditActivity[], n: number): EditActivity[] {
  if (n < 0) throw new Error("Argument out of bounds");
  const keyed: [number, EditActivity][] = [];
  let anchor = 0;
  rows.forEach((row, i) => {
    keyed.push([row.checked ? anchor - n : i, row]);
    if (!row.checked) anchor = i + 1;
  });
  return keyed.sort((a, b) => a[0] - b[0]).map(([, row]) => row);
}

/**
 * Like moveCheckedUp, the other way. (The AngularJS editor this replaces
 * reversed ticked rows that sat side by side when it moved them down; ties
 * here keep their order.)
 */
export function moveCheckedDown(rows: EditActivity[], n: number): EditActivity[] {
  if (n < 0) throw new Error("Argument out of bounds");
  const keyed: [number, number, EditActivity][] = [];
  let anchor = rows.length - 1;
  for (let i = rows.length - 1; i >= 0; i--) {
    const row = rows[i];
    keyed.push([row.checked ? anchor + n : i, i, row]);
    if (!row.checked) anchor = i - 1;
  }
  return keyed.sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(([, , row]) => row);
}

/** Drag and drop: take the row at `from`, and put it where `to` was. */
export function moveRow(rows: EditActivity[], from: number, to: number): EditActivity[] {
  if (from === to || from < 0 || to < 0 || from >= rows.length || to >= rows.length) return rows;
  const next = [...rows];
  next.splice(to, 0, next.splice(from, 1)[0]);
  return next;
}
