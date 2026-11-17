"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { A } from "./link";
import { NewIcon } from "./icons";

type Props = {
  user: { id: number; name: string | null } | null;
  logout: () => Promise<void>;
};

export function Navbar({ user, logout }: Props) {
  const [expanded, setExpanded] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLLIElement>(null);
  const pathname = usePathname();

  // Navigating closes the menus, as a full page load used to.
  const [lastPathname, setLastPathname] = useState(pathname);
  if (pathname !== lastPathname) {
    setLastPathname(pathname);
    setExpanded(false);
    setMenuOpen(false);
  }

  useEffect(() => {
    if (!menuOpen) return;
    const close = (event: MouseEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false);
    };
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, [menuOpen]);

  return (
    <nav className="navbar navbar-default">
      <div className="container-fluid">
        <div className="navbar-header">
          <button
            type="button"
            className={`navbar-toggle${expanded ? "" : " collapsed"}`}
            aria-expanded={expanded}
            aria-controls="navbar"
            onClick={() => setExpanded(!expanded)}
          >
            <span className="sr-only">Toggle navigation</span>
            <span className="icon-bar" />
            <span className="icon-bar" />
            <span className="icon-bar" />
          </button>
          <A className="navbar-brand" href="/">
            ContraDB
          </A>
        </div>
        <div id="navbar" className={`navbar-collapse collapse${expanded ? " in" : ""}`}>
          <ul className="nav navbar-nav">
            <li>
              <p className="navbar-btn">
                <A className="btn btn-default" href="/dances/new">
                  <span>
                    <NewIcon /> New Dance
                  </span>
                </A>
              </p>
            </li>
            <li>
              <A href="/figures">Figures</A>
            </li>
            <li>
              <A href="/programs">Programs</A>
            </li>
            <li>
              <A href="/choreographers">Choreographers</A>
            </li>
            <li>
              <A href="/about">About</A>
            </li>
          </ul>
          <ul className="nav navbar-nav navbar-right">
            {user ? (
              <li ref={menuRef} className={`dropdown${menuOpen ? " open" : ""}`}>
                <a
                  href="#"
                  className="dropdown-toggle"
                  role="button"
                  aria-haspopup="true"
                  aria-expanded={menuOpen}
                  onClick={(event) => {
                    event.preventDefault();
                    setMenuOpen(!menuOpen);
                  }}
                >
                  {user.name} <span className="caret" />
                </a>
                <ul className="dropdown-menu">
                  <li>
                    <A href="/users/edit">account</A>
                  </li>
                  <li>
                    <A href="/dialect">dialect</A>
                  </li>
                  <li>
                    <A href={`/users/${user.id}`}>contributions</A>
                  </li>
                  <li>
                    <form action={logout}>
                      <button type="submit" className="navbar-link dropdown-menu-button">
                        logout
                      </button>
                    </form>
                  </li>
                </ul>
              </li>
            ) : (
              <>
                <li>
                  <A className="navbar-link" href="/users/sign_up">
                    sign up
                  </A>
                </li>
                <li>
                  <A className="navbar-link" href="/users/sign_in">
                    login
                  </A>
                </li>
              </>
            )}
          </ul>
        </div>
      </div>
    </nav>
  );
}
