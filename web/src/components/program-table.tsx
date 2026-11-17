import { deleteProgram } from "@/app/programs/actions";
import type { Viewer } from "@/lib/dances";
import { ConfirmButton } from "./confirm-button";
import { CopyIcon, DeleteIcon, EditIcon } from "./icons";
import { A } from "./link";

export type ProgramTableRow = { id: number; title: string; userId: number; userName: string | null };

type Props = {
  programs: ProgramTableRow[];
  viewer: Viewer;
  /** where to land after deleting a program from this table */
  returnTo: string;
  showUser?: boolean;
};

/** A table of programs, with the actions the viewer may take on each. */
export function ProgramTable({ programs, viewer, returnTo, showUser = true }: Props) {
  if (programs.length < 1) return <p>zero programs</p>;
  return (
    <div className="table-responsive">
      <table className="table table-striped table-bordered table-hover table-condensed contra-table-nonfluid">
        <thead>
          <tr>
            <th colSpan={3}>Actions</th>
            <th>Title</th>
            {showUser && <th>User</th>}
          </tr>
        </thead>
        <tbody>
          {programs.map((program) => {
            const mine = viewer?.id === program.userId;
            return (
              <tr key={program.id}>
                <td>
                  <A href={`/programs/new?copy_program_id=${program.id}`}>
                    <CopyIcon />
                  </A>
                </td>
                <td>
                  {mine && (
                    <A href={`/programs/${program.id}/edit`}>
                      <EditIcon />
                    </A>
                  )}
                </td>
                <td>
                  {mine && (
                    <ConfirmButton
                      action={deleteProgram.bind(null, program.id, returnTo)}
                      confirm={`Delete '${program.title}?'`}
                      className="btn-link-plain"
                    >
                      <DeleteIcon />
                    </ConfirmButton>
                  )}
                </td>
                <td>
                  <strong>
                    <A href={`/programs/${program.id}`}>{program.title}</A>
                  </strong>
                </td>
                {showUser && (
                  <td>
                    <A href={`/users/${program.userId}`}>{program.userName}</A>
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
