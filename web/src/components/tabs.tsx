"use client";

import { type ReactNode, useState } from "react";

type Tab = { id: string; label: string; content: ReactNode };

/** Bootstrap 3 tabs: a row of labels, and the pane of whichever is chosen. */
export function Tabs({ tabs, paneClassName = "" }: { tabs: Tab[]; paneClassName?: string }) {
  const [active, setActive] = useState(tabs[0].id);
  return (
    <>
      <ul className="nav nav-tabs">
        {tabs.map((tab) => (
          <li key={tab.id} className={tab.id === active ? "active" : undefined}>
            <a
              href={`#${tab.id}`}
              onClick={(event) => {
                event.preventDefault();
                setActive(tab.id);
              }}
            >
              {tab.label}
            </a>
          </li>
        ))}
      </ul>
      <div className={`tab-content ${paneClassName}`}>
        {tabs.map((tab) => (
          <div key={tab.id} id={tab.id} className={`tab-pane fade${tab.id === active ? " in active" : ""}`}>
            {tab.content}
          </div>
        ))}
      </div>
    </>
  );
}
