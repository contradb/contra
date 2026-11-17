"use client";

import { useEffect, useState } from "react";

type Props = {
  /** what gyre is called now */
  current: string;
  onSave: (substitution: string) => void;
  onClose: () => void;
};

/** A dialog box for saying what to call "gyre". */
export function GyreDialog({ current, onSave, onClose }: Props) {
  const [substitution, setSubstitution] = useState("");

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <>
      <div className="modal fade in" id="dialect-gyre-modal" style={{ display: "block" }} tabIndex={-1} role="dialog" aria-labelledby="new-idiom-label" onClick={onClose}>
        <div className="modal-dialog" role="document" onClick={(event) => event.stopPropagation()}>
          <div className="modal-content">
            <form
              id="dialect-gyre-modal-form"
              onSubmit={(event) => {
                event.preventDefault();
                onSave(substitution);
              }}
            >
              <div className="modal-header">
                <button type="button" className="close" aria-label="Close" onClick={onClose}>
                  <span aria-hidden="true">&times;</span>
                </button>
                <h4 className="modal-title" id="new-idiom-label">
                  Substitute for ‘<span className="gyre-substitution-view">{current}</span>’
                </h4>
              </div>
              <div className="modal-body">
                <label htmlFor="gyre-dialog-substitution">Substitution</label>
                <br />
                <input
                  type="text"
                  id="gyre-dialog-substitution"
                  className="form-control margin-bottom-20"
                  placeholder="turn by the %S shoulder"
                  value={substitution}
                  onChange={(event) => setSubstitution(event.target.value)}
                  required
                  autoFocus
                />
                <div className="understated">
                  <p className="margin-bottom-20">
                    If you need the direction to show up anywhere but after the move name, use &lsquo;%S&rsquo; to show where. For example
                    <span className="gyre-visible-when-cellphone">
                      {" "}
                      &quot;%S shoulder round&quot; becomes &quot;left shoulder round&quot; or &quot;right shoulder round&quot;. Just &quot;gyre&quot; becomes &quot;gyre left&quot; or &quot;gyre&quot;.
                    </span>
                  </p>
                  <table className="gyre-example-table gyre-invisible-when-cellphone">
                    <tbody>
                      <tr>
                        <td>%S shoulder round</td>
                        <td>→</td>
                        <td>left shoulder round</td>
                        <td>|</td>
                        <td>right shoulder round</td>
                      </tr>
                      <tr>
                        <td>gyre</td>
                        <td>→</td>
                        <td>gyre left</td>
                        <td>|</td>
                        <td>gyre</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-default" onClick={onClose}>
                  Close
                </button>
                <button type="submit" className="btn btn-success">
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
      <div className="modal-backdrop fade in" />
    </>
  );
}
