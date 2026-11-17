/** The radio buttons for how moderators should handle problems in a user's dances. */
export function ModerationChoice({ selected }: { selected: string | undefined }) {
  const choice = (value: string, label: string) => (
    <div className="radio">
      <label>
        <input type="radio" name="moderation" value={value} defaultChecked={selected === value} />
        {label}
      </label>
    </div>
  );
  return (
    <>
      <div className="control-label" style={{ textAlign: "left" }}>
        If an issue is noticed in a dance I have shared, moderators should...
      </div>
      {choice(
        "collaborative",
        "collaborative - edit or reduce sharing permissions for the dance, emailing me the original text",
      )}
      {choice(
        "owner",
        "owner - email me, then if I don't repsond within 2 weeks, reduce sharing permissions for the dance",
      )}
      {choice("hermit", "hermit - reduce sharing permissions for the dance, don't contact me")}
    </>
  );
}

/** The radio buttons for whether to get the newsletter. */
export function NewsletterChoice({ selected }: { selected: boolean }) {
  return (
    <>
      <div className="radio">
        <label>
          <input type="radio" name="news_email" value="true" defaultChecked={selected} />
          Email me about site upgrades
        </label>
      </div>
      <div className="radio">
        <label>
          <input type="radio" name="news_email" value="false" defaultChecked={!selected} />
          No email
        </label>
      </div>
    </>
  );
}

/** A labelled row of a horizontal form. */
export function FormRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="form-group">
      <div className="col-sm-2 contra-label control-label">{label}</div>
      <div className="col-sm-6">{children}</div>
    </div>
  );
}
