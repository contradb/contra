type Props = {
  email: string;
  label?: string;
  subject?: string;
  body?: string;
};

const hexEntities = (s: string) =>
  Array.from(s, (c) => `&#x${c.codePointAt(0)!.toString(16)};`).join("");

/**
 * A mailto: link whose address and label are written as character entities,
 * which keeps the plainest address harvesters from reading them.
 */
export function MailTo({ email, label = email, subject, body }: Props) {
  const query = [
    subject && `subject=${encodeURIComponent(subject)}`,
    body && `body=${encodeURIComponent(body)}`,
  ].filter(Boolean);
  const href = `mailto:${email}` + (query.length ? `?${query.join("&")}` : "");
  return (
    <span
      dangerouslySetInnerHTML={{
        __html: `<a href="${hexEntities(href)}">${hexEntities(label)}</a>`,
      }}
    />
  );
}
