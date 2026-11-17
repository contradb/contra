/** A Bootstrap 3 glyphicon, e.g. <Glyphicon name="plus" /> */
export function Glyphicon({ name, label }: { name: string; label?: string }) {
  return label ? (
    <span className={`glyphicon glyphicon-${name}`} aria-label={label} title={label} />
  ) : (
    <span className={`glyphicon glyphicon-${name}`} aria-hidden="true" />
  );
}

export const ViewIcon = () => <Glyphicon name="list" label="view" />;
export const EditIcon = () => <Glyphicon name="edit" label="edit" />;
export const CopyIcon = () => <Glyphicon name="duplicate" label="copy" />;
export const DeleteIcon = () => <Glyphicon name="trash" label="delete" />;
export const NewIcon = () => <Glyphicon name="plus" />;
export const SaveIcon = () => <Glyphicon name="check" />;
