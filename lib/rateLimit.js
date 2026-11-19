// Simple in-memory limiter used to slow down password guessing on login.
const store = (globalThis.__loginAttempts ||= new Map());
const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILS = 5;

export function isLocked(key) {
  const e = store.get(key);
  if (!e) return 0;
  if (Date.now() - e.first > WINDOW_MS) {
    store.delete(key);
    return 0;
  }
  return e.count >= MAX_FAILS ? Math.ceil((WINDOW_MS - (Date.now() - e.first)) / 1000) : 0;
}

export function recordFail(key) {
  const e = store.get(key);
  if (!e || Date.now() - e.first > WINDOW_MS) store.set(key, { count: 1, first: Date.now() });
  else e.count++;
  if (store.size > 5000) store.clear(); // never grow without bound
}

export function clearFails(key) {
  store.delete(key);
}
