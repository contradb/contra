import * as React from "react"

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
  ariaLabel,
  maxLength,
  onSelect,
}: Props) {
  const [open, setOpen] = React.useState(false)
  const [activeIndex, setActiveIndex] = React.useState(-1)
  const wrapperRef = React.useRef<HTMLDivElement>(null)
  const normalized = React.useMemo(() => normalize(options), [options])

  const matches = React.useMemo(() => {
    const query = value.trim().toLowerCase()
    if (value.length < minLength) return []
    if (!query) return normalized
    return normalized.filter((option) =>
      option.label.toLowerCase().includes(query)
    )
  }, [normalized, value, minLength])

  const show = open && matches.length > 0
  const listId = `${id}-menu`

  const select = (option: AutocompleteOption) => {
    onChange(option.value)
    onSelect?.(option)
    setOpen(false)
    setActiveIndex(-1)
  }

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault()
      setOpen(true)
      setActiveIndex((index) => Math.min(index + 1, matches.length - 1))
    } else if (event.key === "ArrowUp") {
      event.preventDefault()
      setOpen(true)
      setActiveIndex((index) => Math.max(index - 1, 0))
    } else if (event.key === "Enter" && show && activeIndex >= 0) {
      event.preventDefault()
      select(matches[activeIndex])
    } else if (event.key === "Escape") {
      setOpen(false)
      setActiveIndex(-1)
    } else if (event.key === "Tab") {
      setOpen(false)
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
        style={{ display: show ? "block" : "none" }}
        role="listbox"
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
        onFocus={() => {
          if (value.length >= minLength) setOpen(true)
        }}
        onKeyDown={handleKeyDown}
      />
      {list}
    </div>
  )
}
