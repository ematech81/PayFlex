// Idempotency keys for money-moving requests (prevents double-charging on retries).
//
// One key per purchase. If the SAME request is retried after a network error or timeout
// (we never learned the outcome) the same key is reused, so the server replays the original
// result instead of charging again. Once the server has answered (success OR a definite
// error) call releaseIdempotencyKey, so a deliberate repeat purchase gets a fresh key.

const TTL_MS = 10 * 60 * 1000;
const _keys = new Map(); // fingerprint -> { key, at }

const _random = () =>
  `pf-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}${Math.random().toString(36).slice(2, 12)}`;

const _fp = (path, body) => `${path}|${JSON.stringify(body)}`;

export const getIdempotencyKey = (path, body) => {
  const fp = _fp(path, body);
  const hit = _keys.get(fp);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.key;
  const key = _random();
  _keys.set(fp, { key, at: Date.now() });
  return key;
};

export const releaseIdempotencyKey = (path, body) => _keys.delete(_fp(path, body));
