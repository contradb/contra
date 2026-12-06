import * as React from "react"
import { Autocomplete } from "../ui/autocomplete"
import type { DanceEditorData, DancePublish } from "./model"

const HOOK_MAX_LENGTH = 50

function MarkdownDialectAdvertisement() {
  return (
    <div className="fiddly-explanation hide-at-low-res">
      may use{" "}
      <a
        href="https://guides.github.com/features/mastering-markdown/#examples"
        target="_"
      >
        markdown
      </a>{" "}
      formatting &mdash; translated into dialect
    </div>
  )
}

type HeaderProps = {
  data: DanceEditorData
  choreographerNames: string[]
  formationChoices: string[]
}

export function DanceHeader({
  data,
  choreographerNames,
  formationChoices,
}: HeaderProps) {
  const [title, setTitle] = React.useState(
    data.title && data.title.trim() ? data.title : "Untitled"
  )
  const [choreographerName, setChoreographerName] = React.useState(
    data.choreographer_name ?? ""
  )
  const [startType, setStartType] = React.useState(data.start_type ?? "")
  // jQuery UI created its menu lazily on focus. Keep the full lists out of the
  // initial DOM too, so a page for an improper dance does not contain
  // "Becket" anywhere until the formation menu is actually opened.
  const [showChoreographerOptions, setShowChoreographerOptions] =
    React.useState(false)
  const [showFormationOptions, setShowFormationOptions] = React.useState(false)

  return (
    <section className="dance-header-editors">
      <input
        type="text"
        id="dance_title"
        name="dance[title]"
        className="dance-title-edit form-control input-lg"
        value={title}
        onChange={(event) => setTitle(event.target.value)}
      />
      <div onFocus={() => setShowChoreographerOptions(true)}>
        <Autocomplete
          id="choreographer-autocomplete"
          name="dance[choreographer_name]"
          value={choreographerName}
          onChange={setChoreographerName}
          options={showChoreographerOptions ? choreographerNames : []}
          className="form-control"
          placeholder="Choreographer"
          minLength={0}
          skin="jquery-ui"
          autoFocusFirst
        />
      </div>
      <div onFocus={() => setShowFormationOptions(true)}>
        <Autocomplete
          id="start-type-autocomplete"
          name="dance[start_type]"
          value={startType}
          onChange={setStartType}
          options={showFormationOptions ? formationChoices : []}
          className="form-control"
          placeholder="Formation"
          minLength={0}
          skin="jquery-ui"
          autoFocusFirst
        />
      </div>
    </section>
  )
}

export function PreambleSection({ preamble }: { preamble: string }) {
  return (
    <section>
      <label htmlFor="dance_preamble">Preamble</label>
      <textarea
        id="dance_preamble"
        name="dance[preamble]"
        rows={2}
        className="form-control"
        placeholder="Instruct dancers on how to get into formations such as wavy lines. Instruct dancers to identify out-of-set dancers like shadows."
        defaultValue={preamble}
      />
      <MarkdownDialectAdvertisement />
    </section>
  )
}

type DetailsProps = {
  notes: string
  hook: string
  publish: DancePublish
}

export function DanceDetailsSection({ notes, hook, publish }: DetailsProps) {
  const [hookValue, setHookValue] = React.useState(hook ?? "")
  const [publishValue, setPublishValue] = React.useState<DancePublish>(
    publish ?? "all"
  )

  return (
    <>
      <section>
        <div className="field" id="dance-notes">
          <label htmlFor="dance_notes">Notes</label>
          <textarea
            id="dance_notes"
            name="dance[notes]"
            rows={3}
            className="form-control"
            placeholder="include nuanced teaching notes, history, and links to other representations of the dance"
            defaultValue={notes}
          />
          <MarkdownDialectAdvertisement />
        </div>
      </section>

      <section>
        <label htmlFor="dance_hook">Hook</label>
        <input
          type="text"
          id="dance_hook"
          name="dance[hook]"
          maxLength={HOOK_MAX_LENGTH}
          className="form-control"
          placeholder="catches out of Rory O'More spins"
          value={hookValue}
          onChange={(event) => setHookValue(event.target.value)}
        />
        <div className="fiddly-explanation">
          briefly: what niche does ths dance fill?{" "}
          <span className="hide-at-low-res">
            &mdash; translated into dialect
          </span>{" "}
          &mdash; {HOOK_MAX_LENGTH - hookValue.length} characters remaining
        </div>
      </section>

      <section>
        <label>Share</label>
        <div className="publish-edit">
          <label htmlFor="dance_publish_all">
            <input
              type="radio"
              id="dance_publish_all"
              name="dance[publish]"
              value="all"
              checked={publishValue === "all"}
              onChange={() => setPublishValue("all")}
            />{" "}
            everywhere
          </label>
          <label htmlFor="dance_publish_sketchbook">
            <input
              type="radio"
              id="dance_publish_sketchbook"
              name="dance[publish]"
              value="sketchbook"
              checked={publishValue === "sketchbook"}
              onChange={() => setPublishValue("sketchbook")}
            />{" "}
            sketchbook
          </label>
          <label htmlFor="dance_publish_off">
            <input
              type="radio"
              id="dance_publish_off"
              name="dance[publish]"
              value="off"
              checked={publishValue === "off"}
              onChange={() => setPublishValue("off")}
            />{" "}
            private
          </label>
        </div>
      </section>
    </>
  )
}
