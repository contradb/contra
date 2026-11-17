import { deleteDance } from "@/app/dances/actions";
import { type Viewer, isWritable } from "@/lib/dances";
import { ConfirmButton } from "./confirm-button";
import { CopyIcon, DeleteIcon, EditIcon } from "./icons";
import { A } from "./link";

export type DanceTableRow = {
  id: number;
  title: string;
  startType: string;
  userId: number | null;
  userName: string | null;
  choreographerId: number | null;
  choreographerName: string | null;
};

type Props = {
  dances: DanceTableRow[];
  viewer: Viewer;
  /** where to land after deleting a dance from this table */
  returnTo: string;
  showChoreographer?: boolean;
  showUser?: boolean;
};

/** A table of dances, with the actions the viewer may take on each. */
export function DanceTable({ dances, viewer, returnTo, showChoreographer = true, showUser = true }: Props) {
  if (dances.length < 1) return <p>zero dances</p>;
  return (
    <div className="table-responsive">
      <table className="table table-striped table-bordered table-hover table-condensed contra-table-nonfluid">
        <thead>
          <tr>
            <th colSpan={3}>Actions</th>
            <th>Title</th>
            {showChoreographer && <th>Choreographer</th>}
            {showUser && <th>User</th>}
            <th>Formation</th>
          </tr>
        </thead>
        <tbody>
          {dances.map((dance) => {
            const writable = isWritable(dance, viewer);
            return (
              <tr key={dance.id}>
                <td>
                  <A href={`/dances/new?copy_dance_id=${dance.id}`}>
                    <CopyIcon />
                  </A>
                </td>
                <td>
                  {writable && (
                    <A href={`/dances/${dance.id}/edit`}>
                      <EditIcon />
                    </A>
                  )}
                </td>
                <td>
                  {writable && (
                    <ConfirmButton
                      action={deleteDance.bind(null, dance.id, returnTo)}
                      confirm={`Delete '${dance.title}?'`}
                      className="btn-link-plain"
                    >
                      <DeleteIcon />
                    </ConfirmButton>
                  )}
                </td>
                <td>
                  <strong>
                    <A href={`/dances/${dance.id}`}>{dance.title}</A>
                  </strong>
                </td>
                {showChoreographer && (
                  <td>
                    {dance.choreographerId ? (
                      <A href={`/choreographers/${dance.choreographerId}`}>{dance.choreographerName}</A>
                    ) : (
                      <em>nil</em>
                    )}
                  </td>
                )}
                {showUser && (
                  <td>
                    <A href={`/users/${dance.userId}`}>{dance.userName}</A>
                  </td>
                )}
                <td>{dance.startType}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
