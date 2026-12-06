import * as React from "react"
import { createPortal } from "react-dom"

export type AutocompleteOption = {
  label: string
  value: string
}

type Props = {
  id: string
  name?: string
  value: string
  onChange: (value: string) => void
  options: Array<AutocompleteOption | string>
  className?: string
  placeholder?: string
  autoFocus?: boolean
  // jQuery UI's autoFocus: highlight the first match when the menu opens.
  // The dance editor's old autocomplete enabled it for both header fields.
  autoFocusFirst?: boolean
  minLength?: number
  skin?: "jquery-ui" | "angucomplete"
  ariaLabel?: string
  maxLength?: number
  onSelect?: (option: AutocompleteOption) => void
}

function normalize(
  options: Array<AutocompleteOption | string>
): AutocompleteOption[] {
  return options.map((option) =>
    typeof option === "string" ? { label: option, value: option } : option
  )
}

function Highlighted({ text, query }: { text: string; query: string }) {
  if (!query) return <>{text}</>
  const index = text.toLowerCase().indexOf(query.toLowerCase())
  if (index < 0) return <>{text}</>
  return (
    <>
      {text.slice(0, index)}
      <span className="autocomplete-match-text">
        {text.slice(index, index + query.length)}
      </span>
      {text.slice(index + query.length)}
    </>
  )
}

export function Autocomplete({
  id,
  name,
  value,
  onChange,
  options,
  className = "form-control",
  placeholder,
  autoFocus,
  minLength = 0,
  skin = "jquery-ui",
  autoFocusFirst = skin === "jquery-ui",
  ariaLabel,
  maxLength,
  onSelect,
}: Props) {
  const [open, setOpen] = React.useState(false)
  const [activeIndex, setActiveIndex] = React.useState(-1)
  const [menuPosition, setMenuPosition] = React.useState({
    top: 0,
    left: 0,
    width: 0,
  })
  const wrapperRef = React.useRef<HTMLDivElement>(null)
  const inputRef = React.useRef<HTMLInputElement>(null)
  const normalized = React.useMemo(() => normalize(options), [options])

  const matches = React.useMemo(() => {
    // jQuery UI matches the raw term, whitespace included.
    const query = value.toLowerCase()
    if (value.length < minLength) return []
    if (!query) return normalized
    return normalized.filter((option) =>
      option.label.toLowerCase().includes(query)
    )
  }, [normalized, value, minLength])

  const show = open && matches.length > 0
  const listId = `${id}-menu`

  // jQuery UI re-highlights the first item each time the menu is rebuilt.
  React.useEffect(() => {
    if (show && autoFocusFirst) setActiveIndex(0)
  }, [show, autoFocusFirst, matches])

  // jQuery UI moves its menu to the body, outside any parent stacking context,
  // so it stays above later fields and dropdown menus. Do the same and keep the
  // fixed position in sync while the page scrolls or resizes.
  React.useLayoutEffect(() => {
    if (skin !== "jquery-ui" || !show) return

    const updatePosition = () => {
      const input = inputRef.current
      if (!input) return
      const rect = input.getBoundingClientRect()
      setMenuPosition({
        top: rect.bottom,
        left: rect.left,
        width: rect.width,
      })
    }

    updatePosition()
    window.addEventListener("resize", updatePosition)
    window.addEventListener("scroll", updatePosition, true)
    return () => {
      window.removeEventListener("resize", updatePosition)
      window.removeEventListener("scroll", updatePosition, true)
    }
  }, [skin, show])

  const select = (option: AutocompleteOption) => {
    onChange(option.value)
    onSelect?.(option)
    setOpen(false)
    setActiveIndex(-1)
  }

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault()
      if (!show) {
        setOpen(true)
        if (autoFocusFirst) setActiveIndex(0)
        return
      }
      // jQuery UI clears the highlight past the last item instead of wrapping.
      setActiveIndex((index) => (index >= matches.length - 1 ? -1 : index + 1))
    } else if (event.key === "ArrowUp") {
      event.preventDefault()
      if (!show) {
        setOpen(true)
        if (autoFocusFirst) setActiveIndex(0)
        return
      }
      setActiveIndex((index) =>
        index < 0 ? matches.length - 1 : index === 0 ? -1 : index - 1
      )
    } else if (event.key === "Enter" && show && activeIndex >= 0) {
      event.preventDefault()
      select(matches[activeIndex])
    } else if (event.key === "Escape") {
      event.preventDefault()
      setOpen(false)
      setActiveIndex(-1)
    } else if (event.key === "Tab") {
      // jQuery UI commits the highlighted item before the focus moves on.
      if (show && activeIndex >= 0) {
        select(matches[activeIndex])
      } else {
        setOpen(false)
        setActiveIndex(-1)
      }
    }
  }

  const list =
    skin === "angucomplete" ? (
      <div
        id={listId}
        className="angucomplete-dropdown"
        style={{ display: show || open ? "block" : "none" }}
        role="listbox"
      >
        {!show && open && value.length >= minLength && (
          <div className="angucomplete-searching">No results found</div>
        )}
        {matches.map((option, index) => (
          <div
            key={`${option.value}-${index}`}
            className={`angucomplete-row${
              index === activeIndex ? " angucomplete-selected-row" : ""
            }`}
            role="option"
            aria-selected={index === activeIndex}
            onMouseDown={(event) => event.preventDefault()}
            onMouseEnter={() => setActiveIndex(index)}
            onClick={() => select(option)}
          >
            <div className="angucomplete-title">
              <Highlighted text={option.label} query={value} />
            </div>
          </div>
        ))}
      </div>
    ) : (
      <ul
        id={listId}
        className="ui-autocomplete ui-front ui-menu ui-widget ui-widget-content"
        style={{
          display: show ? "block" : "none",
          // Fixed to the viewport through a portal so no ancestor's stacking
          // context can paint another element over the dropdown.
          position: "fixed",
          top: menuPosition.top,
          left: menuPosition.left,
          width: "max-content",
          minWidth: menuPosition.width,
          zIndex: 2000,
        }}
        role="listbox"
        onMouseDown={(event) => event.preventDefault()}
      >
        {matches.map((option, index) => (
          <li
            key={`${option.value}-${index}`}
            className="ui-menu-item"
            role="option"
            aria-selected={index === activeIndex}
            onMouseDown={(event) => event.preventDefault()}
            onMouseEnter={() => setActiveIndex(index)}
            onClick={() => select(option)}
          >
            <div
              className={`ui-menu-item-wrapper${
                index === activeIndex ? " ui-state-active" : ""
              }`}
            >
              {option.label}
            </div>
          </li>
        ))}
      </ul>
    )

  const renderedList =
    skin === "jquery-ui" && typeof document !== "undefined"
      ? createPortal(list, document.body)
      : list

  return (
    <div
      ref={wrapperRef}
      className={skin === "angucomplete" ? "angucomplete-holder" : "ui-front"}
      style={skin === "angucomplete" ? undefined : { position: "relative" }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setOpen(false)
          setActiveIndex(-1)
        }
      }}
    >
      <input
        ref={inputRef}
        id={id}
        name={name}
        type="text"
        className={className}
        value={value}
        placeholder={placeholder}
        autoFocus={autoFocus}
        maxLength={maxLength}
        aria-label={ariaLabel}
        aria-autocomplete="list"
        aria-expanded={show}
        aria-controls={listId}
        aria-activedescendant={
          activeIndex >= 0 ? `${listId}-${activeIndex}` : undefined
        }
        autoComplete="off"
        onChange={(event) => {
          onChange(event.target.value)
          setOpen(event.target.value.length >= minLength)
          setActiveIndex(-1)
        }}
        onKeyDown={handleKeyDown}
      />
      {renderedList}
    </div>
  )
}
