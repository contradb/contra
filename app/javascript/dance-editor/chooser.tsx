import * as React from "react"
import {
  chooser as getChooser,
  dancerMenuForChooser,
  heyLengthMenu,
} from "libfigure/chooser"
import { dancerMenuLabel, heyLengthSubstitution } from "libfigure/define-figure"
import {
  anglesForMove,
  degreesToPlaces,
  degreesToRotations,
} from "libfigure/move"
import { wristGrips } from "libfigure/param"
import { BEATS_OPTIONS, normalizeChooserValue } from "./figure-layout"
import type { DanceFigure, Dialect } from "./model"

type Props = {
  figure: DanceFigure
  chooserName: string
  dialect: Dialect
  value: any
  onChange: (value: any) => void
}

type RadioOption = {
  label: string
  value: string | number | boolean
  labelClassName?: string
  inputClassName?: string
}

function RadioGroup({
  options,
  value,
  onChange,
  multiline = false,
  textFirst = false,
}: {
  options: RadioOption[]
  value: any
  onChange: (value: any) => void
  multiline?: boolean
  textFirst?: boolean
}) {
  return (
    <>
      {options.map((option) => {
        const className =
          option.labelClassName ??
          `radio-tweaks${multiline ? " figure-multiline-radio" : ""}`
        const input = (
          <input
            type="radio"
            className={option.inputClassName}
            value={String(option.value)}
            checked={value === option.value}
            onChange={() => onChange(option.value)}
          />
        )
        return (
          <label key={String(option.value)} className={className}>
            {textFirst ? (
              <>
                {option.label} {input}
              </>
            ) : (
              <>
                {input} {option.label}
              </>
            )}
          </label>
        )
      })}
    </>
  )
}

function StringSelect({
  value,
  options,
  onChange,
}: {
  value: any
  options: Array<{ value: string; label: string }>
  onChange: (value: any) => void
}) {
  return (
    <select
      className="form-control"
      value={typeof value === "string" ? value : ""}
      onChange={(event) => onChange(event.target.value)}
    >
      {options.map((option, index) => (
        <option key={`${option.value}-${index}`} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  )
}

function NumberSelect({
  chooserName,
  value,
  options,
  onChange,
}: {
  chooserName: string
  value: any
  options: Array<{ value: number | string; label: string }>
  onChange: (value: any) => void
}) {
  return (
    <select
      className="form-control"
      value={value === undefined || value === null ? "" : String(value)}
      onChange={(event) =>
        onChange(normalizeChooserValue(chooserName, event.target.value))
      }
    >
      {options.map((option, index) => (
        <option key={`${option.value}-${index}`} value={String(option.value)}>
          {option.label}
        </option>
      ))}
    </select>
  )
}

// One branch per ng-if in app/views/dances/_chooser.html.erb, in the same
// order and with the same labels.
export function ParameterControl({
  figure,
  chooserName,
  dialect,
  value,
  onChange,
}: Props): React.JSX.Element | null {
  switch (chooserName) {
    case "chooser_boolean":
      return (
        <div>
          <input
            type="checkbox"
            className="balance_edit"
            checked={Boolean(value)}
            onChange={(event) => onChange(event.target.checked)}
          />
        </div>
      )

    case "chooser_beats":
      return (
        <div>
          <NumberSelect
            chooserName={chooserName}
            value={value}
            options={BEATS_OPTIONS.map((beats) => ({
              value: beats,
              label: String(beats),
            }))}
            onChange={(beats) => onChange(beats)}
          />
        </div>
      )

    case "chooser_spin":
      return (
        <div>
          <RadioGroup
            value={value}
            onChange={onChange}
            textFirst
            options={[
              {
                label: "clockwise",
                value: true,
                labelClassName: "radio-tweaks form-check-label",
                inputClassName: "form-check-inline",
              },
              { label: "ccw", value: false },
            ]}
          />
        </div>
      )

    case "chooser_left_right_spin":
      return (
        <div>
          <RadioGroup
            value={value}
            onChange={onChange}
            options={[
              { label: "left", value: true },
              { label: "right", value: false },
            ]}
          />
        </div>
      )

    case "chooser_right_left_hand":
    case "chooser_right_left_shoulder":
      return (
        <div>
          <RadioGroup
            value={value}
            onChange={onChange}
            options={[
              { label: "left", value: false },
              { label: "right", value: true },
            ]}
          />
        </div>
      )

    case "chooser_revolutions":
      return (
        <div>
          <NumberSelect
            chooserName={chooserName}
            value={value}
            options={(anglesForMove(figure.move) as number[]).map(
              (degrees) => ({
                value: degrees,
                label: degreesToRotations(degrees),
              })
            )}
            onChange={onChange}
          />
        </div>
      )

    case "chooser_places":
      return (
        <div>
          <NumberSelect
            chooserName={chooserName}
            value={value}
            options={(anglesForMove(figure.move) as number[]).map(
              (degrees) => ({
                value: degrees,
                label: degreesToPlaces(degrees),
              })
            )}
            onChange={onChange}
          />
        </div>
      )

    case "chooser_dancers":
    case "chooser_pair":
    case "chooser_pair_or_everyone":
    case "chooser_pairc_or_everyone":
    case "chooser_pairz":
    case "chooser_pairz_or_unspecified":
    case "chooser_pairs":
    case "chooser_pairs_or_ones_or_twos":
    case "chooser_pairs_or_everyone":
    case "chooser_dancer":
    case "chooser_role":
    case "chooser_hetero": {
      const menu = (dancerMenuForChooser(getChooser(chooserName as any)) ??
        []) as string[]
      return (
        <div>
          <StringSelect
            value={value}
            options={menu.map((dancer) => ({
              value: dancer,
              label: dancerMenuLabel(dancer, dialect),
            }))}
            onChange={onChange}
          />
        </div>
      )
    }

    case "chooser_text":
      return (
        <div>
          <input
            type="text"
            className="form-control"
            value={typeof value === "string" ? value : ""}
            onChange={(event) => onChange(event.target.value)}
          />
        </div>
      )

    case "chooser_star_grip":
      return (
        <div>
          <StringSelect
            value={value}
            options={(wristGrips as string[]).map((grip) => ({
              value: grip,
              label: grip,
            }))}
            onChange={onChange}
          />
        </div>
      )

    case "chooser_march_facing":
      return (
        <div>
          <RadioGroup
            value={value}
            onChange={onChange}
            multiline
            options={[
              { label: "forward", value: "forward" },
              {
                label: "forward then backward",
                value: "forward then backward",
              },
              { label: "backward", value: "backward" },
            ]}
          />
        </div>
      )

    case "chooser_slide":
      return (
        <div>
          <RadioGroup
            value={value}
            onChange={onChange}
            options={[
              { label: "left", value: true },
              { label: "right", value: false },
            ]}
          />
        </div>
      )

    case "chooser_set_direction":
      return (
        <div>
          <StringSelect
            value={value}
            onChange={onChange}
            options={[
              { value: "along", label: "along the set" },
              { value: "across", label: "across the set" },
              { value: "right diagonal", label: "right diagonal" },
              { value: "left diagonal", label: "left diagonal" },
            ]}
          />
        </div>
      )

    case "chooser_set_direction_acrossish":
      return (
        <div>
          <StringSelect
            value={value}
            onChange={onChange}
            options={[
              { value: "across", label: "across the set" },
              { value: "right diagonal", label: "right diagonal" },
              { value: "left diagonal", label: "left diagonal" },
            ]}
          />
        </div>
      )

    case "chooser_set_direction_grid":
      return (
        <div>
          <StringSelect
            value={value}
            onChange={onChange}
            options={[
              { value: "along", label: "along the set" },
              { value: "across", label: "across the set" },
            ]}
          />
        </div>
      )

    case "chooser_set_direction_figure_8":
      return (
        <div>
          <StringSelect
            value={value}
            onChange={onChange}
            options={[
              { value: "", label: "" },
              { value: "above", label: "above" },
              { value: "below", label: "below" },
              { value: "across", label: "across" },
            ]}
          />
        </div>
      )

    case "chooser_gate_direction":
      return (
        <div>
          <StringSelect
            value={value}
            onChange={onChange}
            options={[
              { value: "up", label: "up the set" },
              { value: "down", label: "down the set" },
              { value: "in", label: "into the set" },
              { value: "out", label: "out of the set" },
            ]}
          />
        </div>
      )

    case "chooser_slice_return":
      return (
        <div>
          <StringSelect
            value={value}
            onChange={onChange}
            options={[
              { value: "straight", label: "straight back" },
              { value: "diagonal", label: "diagonal back" },
              { value: "none", label: "none" },
            ]}
          />
        </div>
      )

    case "chooser_slice_increment":
      return (
        <div>
          <RadioGroup
            value={value}
            onChange={onChange}
            options={[
              { label: "couple", value: "couple" },
              { label: "dancer", value: "dancer" },
            ]}
          />
        </div>
      )

    case "chooser_all_or_center_or_outsides":
      return (
        <div>
          <StringSelect
            value={value}
            onChange={onChange}
            options={[
              { value: "all", label: "all" },
              { value: "center", label: "center" },
              { value: "outsides", label: "outsides" },
            ]}
          />
        </div>
      )

    case "chooser_down_the_hall_ender":
      return (
        <div>
          <StringSelect
            value={value}
            onChange={onChange}
            options={[
              { value: "", label: "" },
              { value: "turn-couple", label: "turn as a couple" },
              { value: "turn-alone", label: "turn alone" },
              { value: "circle", label: "bend into a ring" },
              { value: "cozy", label: "cozy line" },
              { value: "cloverleaf", label: "cloverleaf" },
              { value: "thread-needle", label: "thread the needle" },
              {
                value: "right-high",
                label: "right hand high, left hand low",
              },
              { value: "sliding-doors", label: "sliding doors" },
            ]}
          />
        </div>
      )

    case "chooser_zig_zag_ender":
      return (
        <div>
          <StringSelect
            value={value}
            onChange={onChange}
            options={[
              { value: "", label: "none" },
              { value: "ring", label: "into a ring" },
              { value: "allemande", label: "trailing two catch hands" },
            ]}
          />
        </div>
      )

    case "chooser_give":
      return (
        <div>
          <RadioGroup
            value={value}
            onChange={onChange}
            options={[
              { label: "give & take", value: true },
              { label: "take", value: false },
            ]}
          />
        </div>
      )

    case "chooser_go_back":
      return (
        <div>
          <RadioGroup
            value={value}
            onChange={onChange}
            multiline
            options={[
              { label: "forward & back", value: true },
              { label: "forward", value: false },
            ]}
          />
        </div>
      )

    case "chooser_half_or_full":
      return (
        <div>
          <RadioGroup
            value={value}
            onChange={onChange}
            options={[
              { label: "half", value: 0.5 },
              { label: "full", value: 1.0 },
            ]}
          />
        </div>
      )

    case "chooser_swing_prefix":
      return (
        <div>
          <RadioGroup
            value={value}
            onChange={onChange}
            options={[
              { label: "none", value: "none" },
              { label: "balance", value: "balance" },
              { label: "meltdown", value: "meltdown" },
            ]}
          />
        </div>
      )

    case "chooser_hey_length":
      return (
        <div>
          <StringSelect
            value={value}
            onChange={onChange}
            options={(heyLengthMenu as string[]).map((heyLength) => ({
              value: heyLength,
              label: heyLengthSubstitution(heyLength, dialect),
            }))}
          />
        </div>
      )

    default:
      console.warn(`Unknown chooser ${chooserName}`)
      return null
  }
}
