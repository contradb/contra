import React, { useEffect, useRef, useState } from "react"

/**
 * Bootstrap's dropdown markup, opened and closed by React instead of by
 * Bootstrap's jQuery plugin, which this app doesn't load. It closes when the
 * user picks an item, clicks elsewhere, or presses escape.
 */
export const Dropdown = ({
  toggleClassName,
  toggleContent,
  menuClassName,
  children,
}: {
  toggleClassName: string
  toggleContent: React.ReactNode
  menuClassName: string
  children: React.ReactNode
}): React.JSX.Element => {
  const [open, setOpen] = useState(false)
  const group = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const close = (e: Event) => {
      if (e.type === "keydown" && (e as KeyboardEvent).key !== "Escape") return
      if (e.type === "click" && group.current?.contains(e.target as Node))
        return
      setOpen(false)
    }
    document.addEventListener("click", close)
    document.addEventListener("keydown", close)
    return () => {
      document.removeEventListener("click", close)
      document.removeEventListener("keydown", close)
    }
  }, [open])
  return (
    <div className={"btn-group" + (open ? " open" : "")} ref={group}>
      <button
        type="button"
        className={"btn btn-default dropdown-toggle " + toggleClassName}
        aria-haspopup="true"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {toggleContent}
      </button>
      <ul
        className={"dropdown-menu " + menuClassName}
        onClick={() => setOpen(false)}
      >
        {children}
      </ul>
    </div>
  )
}

export default Dropdown
