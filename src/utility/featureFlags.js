// Server-controlled feature flags. Defaults are the SAFE values (money-out OFF)
// so a slow or failed fetch can never expose a disabled feature.
import { useEffect, useState } from 'react';
import { GeneralApiIPAddress } from 'utility/apiIPAdress';

const DEFAULTS = { transfers: false };
let cached = null;
let inflight = null;

const load = () => {
  if (cached) return Promise.resolve(cached);
  if (!inflight) {
    inflight = fetch(`${GeneralApiIPAddress}/app-config`)
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => { cached = { ...DEFAULTS, ...(j?.features || {}) }; return cached; })
      .catch(() => DEFAULTS)
      .finally(() => { inflight = null; });
  }
  return inflight;
};

export const useFeatureFlags = () => {
  const [flags, setFlags] = useState(cached || DEFAULTS);
  useEffect(() => {
    let alive = true;
    load().then((f) => { if (alive) setFlags(f); });
    return () => { alive = false; };
  }, []);
  return flags;
};
