"use client";

import { useLayoutEffect, useRef, useState } from "react";

type Props = {
  checked: boolean;
  onChange: (checked: boolean) => void;
  name?: string;
  on?: string;
  off?: string;
  /** Bootstrap button size */
  size?: "mini" | "small" | "normal";
  /** Bootstrap button style of the "on" side: primary, success, ... */
  onStyle?: string;
  className?: string;
  "aria-label"?: string;
};

const SIZE_CLASS = { mini: "btn-xs", small: "btn-sm", normal: "" };

/**
 * A checkbox drawn as a sliding switch. It produces the same markup as the
 * bootstrap-toggle jQuery plugin did, so that plugin's stylesheet styles it.
 */
export function Toggle({
  checked,
  onChange,
  name,
  on = "On",
  off = "Off",
  size = "normal",
  onStyle = "primary",
  className = "",
  ...aria
}: Props) {
  const sizeClass = SIZE_CLASS[size];
  const ref = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<{ width: number; height: number } | null>(null);

  // The switch is as wide as its wider label plus half the handle, which
  // can only be known by measuring.
  useLayoutEffect(() => {
    const measure = (text: string, extraClass: string) => {
      const probe = document.createElement("span");
      probe.className = `btn ${extraClass} ${sizeClass}`;
      probe.style.cssText = "position:absolute;visibility:hidden;white-space:nowrap";
      probe.textContent = text;
      ref.current!.parentElement!.appendChild(probe);
      const size = { width: probe.offsetWidth, height: probe.offsetHeight };
      probe.remove();
      return size;
    };
    const onSize = measure(on, `btn-${onStyle}`);
    const offSize = measure(off, "btn-default");
    const handle = measure("", "btn-default");
    setBox({
      width: Math.max(onSize.width, offSize.width) + handle.width / 2,
      height: Math.max(onSize.height, offSize.height),
    });
  }, [on, off, onStyle, sizeClass]);

  return (
    <div
      ref={ref}
      className={`toggle btn ${checked ? `btn-${onStyle}` : "btn-default off"} ${sizeClass} ${className}`}
      style={box ?? { visibility: "hidden" }}
      onClick={() => onChange(!checked)}
    >
      <input
        type="checkbox"
        name={name}
        data-onstyle={onStyle}
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        onClick={(event) => event.stopPropagation()}
        {...aria}
      />
      <div className="toggle-group">
        <label className={`btn btn-${onStyle} ${sizeClass} toggle-on`}>{on}</label>
        <label className={`btn btn-default ${sizeClass} active toggle-off`}>{off}</label>
        <span className={`toggle-handle btn btn-default ${sizeClass}`} />
      </div>
    </div>
  );
}
