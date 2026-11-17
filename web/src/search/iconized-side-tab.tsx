import React from "react"

export const IconizedSideTab = ({
  label,
  onToggle,
}: {
  label: "program" | "filters"
  onToggle: () => void
}): React.JSX.Element => {
  const onRightSide = label === "program"
  const sideClass = onRightSide
    ? "side-panel-toggle-iconized-right"
    : "side-panel-toggle-iconized-left"
  const buttonClass = label === "program" ? "toggle-program" : "toggle-filters"
  const glyphicon = onRightSide ? "glyphicon-menu-left" : "glyphicon-menu-right"
  const labelJSX = []
  for (let i = 0; i < label.length; i++)
    labelJSX.push(<div key={i}>{label.charAt(i)}</div>)
  const classes = `side-panel-toggle side-panel-toggle-iconized ${sideClass}`
  const button = (
    <div className={classes}>
      <button className={buttonClass} onClick={onToggle}>
        <h2>
          <div>
            <span className={"glyphicon " + glyphicon} />
          </div>
          {labelJSX}
        </h2>
      </button>
    </div>
  )
  return button
}

export default IconizedSideTab
