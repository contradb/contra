"use client";

import { useState, useTransition } from "react";
import { setDanceTag } from "@/app/dances/actions";
import { Toggle } from "./toggle";

type Props = {
  danceId: number;
  tag: { id: number; name: string; glyphicon: string; bootstrapColor: string | null };
  /** how many other users have applied this tag to this dance */
  otherCount: number;
  initiallyOn: boolean;
  /** sentences describing the tag with and without the viewer's own */
  onSentence: string | null;
  offSentence: string | null;
  /** where to send a visitor who tries the switch without being logged in */
  loginHref: string | null;
};

/** One tag on a dance's page: how many users applied it, and a switch for the viewer's own. */
export function DanceTag({ danceId, tag, otherCount, initiallyOn, onSentence, offSentence, loginHref }: Props) {
  const [on, setOn] = useState(initiallyOn);
  const [pending, startTransition] = useTransition();
  const count = otherCount + (on ? 1 : 0);

  const change = (checked: boolean) => {
    if (loginHref) {
      window.location.href = loginHref;
      return;
    }
    setOn(checked);
    startTransition(async () => {
      try {
        setOn((await setDanceTag(danceId, tag.id, checked)).on);
      } catch {
        setOn(!checked);
      }
    });
  };

  const icon = pending ? "glyphicon-time" : `${tag.glyphicon}${count > 0 ? "" : " invisible"}`;
  return (
    <div className="tag-constellation" data-tag-id={tag.id}>
      <table>
        <tbody>
          <tr>
            <td className="tag-icon-td">
              <span className={`glyphicon ${icon} ${tag.bootstrapColor ? `text-${tag.bootstrapColor}` : ""}`} />
            </td>
            <td className="tag-main-td">
              <span className={`tag-label${count === 0 ? " tag-label-untagged" : ""}`}>{tag.name}</span>{" "}
              <span className="tag-multiplier badge">{count > 0 ? count : ""}</span>
              <div className="tag-toggle-container">
                <Toggle
                  className="tag-checkbox"
                  name="checked"
                  size="mini"
                  onStyle={tag.bootstrapColor ?? "primary"}
                  checked={on}
                  onChange={change}
                  aria-label={tag.name}
                />
              </div>
              <div className="tag-documentation-container">
                <span className="understated">{on ? onSentence : offSentence}</span>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}
