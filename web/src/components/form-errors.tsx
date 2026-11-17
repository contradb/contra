/** The box at the top of a form listing why it couldn't be saved. */
export function FormErrors({ errors, thing }: { errors: string[]; thing: string }) {
  if (errors.length === 0) return null;
  return (
    <div id="error_explanation">
      <h2>
        {errors.length} {errors.length === 1 ? "error" : "errors"} prohibited this {thing} from being saved:
      </h2>
      <ul>
        {errors.map((message) => (
          <li key={message}>{message}</li>
        ))}
      </ul>
    </div>
  );
}
