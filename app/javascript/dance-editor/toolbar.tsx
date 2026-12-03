import * as React from "react"

type ButtonProps = Omit<
  React.ButtonHTMLAttributes<HTMLButtonElement>,
  "disabled"
> & {
  disabled?: boolean
}

// The frozen CSS/specs use Bootstrap 3's disabled="disabled" attribute. React
// normally renders a boolean disabled attribute as disabled="", so set the
// attribute imperatively and leave it out of React's diff.
function LegacyDisabledButton({
  disabled = false,
  children,
  ...props
}: ButtonProps) {
  const ref = React.useRef<HTMLButtonElement>(null)

  React.useLayoutEffect(() => {
    const button = ref.current
    if (!button) return
    if (disabled) {
      button.setAttribute("disabled", "disabled")
    } else {
      button.removeAttribute("disabled")
    }
  }, [disabled])

  return (
    <button ref={ref} {...props}>
      {children}
    </button>
  )
}

type Props = {
  hasSelection: boolean
  canRotate: boolean
  onAdd: () => void
  onRemove: () => void
  onRotate: () => void
}

export function FigureToolbar({
  hasSelection,
  canRotate,
  onAdd,
  onRemove,
  onRotate,
}: Props) {
  return (
    <div className="actions figure-editor-actions">
      <label htmlFor="dance_figures">Figures</label>
      <div className="btn-group btn-group-justified btn-group-lg" role="group">
        <div className="btn-group">
          <button
            name="button"
            type="button"
            className="btn btn-default add-figure"
            title="add a new figure"
            aria-label="add a new figure at the end of the list"
            onClick={onAdd}
          >
            <span
              className="glyphicon glyphicon-plus"
              aria-hidden="true"
            ></span>{" "}
            Add
          </button>
        </div>
        <div className="btn-group">
          <LegacyDisabledButton
            name="button"
            type="button"
            disabled={!hasSelection}
            className="btn btn-default delete-figure"
            title="delete the current figure"
            aria-label="delete the last figure"
            onClick={onRemove}
          >
            <span
              className="glyphicon glyphicon-remove"
              aria-hidden="true"
            ></span>{" "}
            Remove
          </LegacyDisabledButton>
        </div>
        <div className="btn-group">
          <LegacyDisabledButton
            name="button"
            type="button"
            disabled={!canRotate}
            className="btn btn-default rotate-figures"
            title="rotate figures, putting the last one first and bumping the rest down"
            aria-label="rotate figures, putting the last one first and bumping the rest down"
            onClick={onRotate}
          >
            <span
              className="glyphicon glyphicon-retweet"
              aria-hidden="true"
            ></span>{" "}
            Rotate
          </LegacyDisabledButton>
        </div>
      </div>
    </div>
  )
}
