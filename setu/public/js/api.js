import { TZ } from './config.js';
import { t } from './state.js';

/** POST to the serverless function; always sends the browser timezone. Throws a user-readable Error. */
export async function post(body) {
  const res = await fetch('/api/analyze', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ tz: TZ, ...body }) });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || t('err'));
  return json;
}
