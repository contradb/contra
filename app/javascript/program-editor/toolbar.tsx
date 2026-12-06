import * as React from "react"

type Props = {
  selectedCount: number
  onAdd: () => void
  onSelectAll: () => void
  onSelectNone: () => void
  onDeleteSelected: () => void
  onMoveUp: () => void
  onMoveDown: () => void
  onMoveToTop: () => void
  onMoveToBottom: () => void
}

type ButtonProps = {
  label: string
  onClick: () => void
  disabled?: boolean
  className?: string
  children: React.ReactNode
}

function ToolbarButton({
  label,
  onClick,
  disabled,
  className = "btn btn-default",
  children,
}: ButtonProps) {
  return (
    <button
      name="button"
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={className}
      aria-label={label}
      title={label}
    >
      {children}
    </button>
  )
}

// The old two-row button table. Disabled state is the old
// `0 == checkedActivityCount(...)`, and the icons/classes are unchanged.
export function ActivitiesToolbar({
  selectedCount,
  onAdd,
  onSelectAll,
  onSelectNone,
  onDeleteSelected,
  onMoveUp,
  onMoveDown,
  onMoveToTop,
  onMoveToBottom,
}: Props) {
  const nothingSelected = 0 === selectedCount

  return (
    <div className="container">
      <div className="row">
        <table className="activity-editor-table col-xs-12">
          <tbody>
            <tr>
              <td>
                <div
                  className="btn-group-vertical activity-editor-button-single-stack"
                  role="group"
                >
                  <ToolbarButton
                    label="add row"
                    onClick={onAdd}
                    className="btn btn-default activity-editor-button"
                  >
                    <span
                      className="glyphicon glyphicon-plus"
                      aria-hidden="true"
                    />
                  </ToolbarButton>
                </div>
              </td>
              <td>
                <div
                  className="btn-group-vertical activity-editor-button-single-stack"
                  role="group"
                >
                  <ToolbarButton label="select all" onClick={onSelectAll}>
                    <span
                      className="glyphicon glyphicon-check"
                      aria-hidden="true"
                    />
                  </ToolbarButton>
                </div>
              </td>
              <td rowSpan={2}>
                <div
                  className="btn-group-vertical activity-editor-button-double-stack"
                  role="group"
                >
                  <ToolbarButton
                    label="move up"
                    onClick={onMoveUp}
                    disabled={nothingSelected}
                  >
                    <span
                      className="glyphicon glyphicon-triangle-top"
                      aria-hidden="true"
                    />
                  </ToolbarButton>
                  <ToolbarButton
                    label="move down"
                    onClick={onMoveDown}
                    disabled={nothingSelected}
                  >
                    <span
                      className="glyphicon glyphicon-triangle-bottom"
                      aria-hidden="true"
                    />
                  </ToolbarButton>
                </div>
              </td>
              <td rowSpan={2}>
                <div
                  className="btn-group-vertical activity-editor-button-double-stack"
                  role="group"
                >
                  <ToolbarButton
                    label="move to top"
                    onClick={onMoveToTop}
                    disabled={nothingSelected}
                  >
                    <span
                      className="glyphicon glyphicon-fast-backward contra-rotate-90"
                      aria-hidden="true"
                    />
                  </ToolbarButton>
                  <ToolbarButton
                    label="move to bottom"
                    onClick={onMoveToBottom}
                    disabled={nothingSelected}
                  >
                    <span
                      className="glyphicon glyphicon-fast-forward contra-rotate-90"
                      aria-hidden="true"
                    />
                  </ToolbarButton>
                </div>
              </td>
            </tr>
            <tr>
              <td>
                <div
                  className="btn-group-vertical activity-editor-button-single-stack"
                  role="group"
                >
                  <ToolbarButton
                    label="delete selected"
                    onClick={onDeleteSelected}
                    disabled={nothingSelected}
                  >
                    <span
                      className="glyphicon glyphicon-remove"
                      aria-hidden="true"
                    />
                  </ToolbarButton>
                </div>
              </td>
              <td>
                <div
                  className="btn-group-vertical activity-editor-button-single-stack"
                  role="group"
                >
                  <ToolbarButton label="select none" onClick={onSelectNone}>
                    <span
                      className="glyphicon glyphicon-unchecked"
                      aria-hidden="true"
                    />
                  </ToolbarButton>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default ActivitiesToolbar
