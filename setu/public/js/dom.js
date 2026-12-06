/** Tiny DOM helpers. All text goes through textContent, so user data can never become markup. */
export const $ = id => document.getElementById(id);
export function h(tag, cls, text) {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text != null) el.textContent = text;
  return el;
}
