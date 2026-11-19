// Client-side cache for GET /api requests.
// Going back to a page you already opened shows its data instantly instead of reloading it.
//  - cached for TTL_MS
//  - identical in-flight requests are shared
//  - any POST/PUT/PATCH/DELETE to /api clears the cache so edited data is always fresh
const TTL_MS = 2 * 60 * 1000;
const SKIP = ["/api/reports/export", "/api/auth/"];

if (typeof window !== "undefined" && !window.__fetchCacheInstalled) {
  window.__fetchCacheInstalled = true;

  const nativeFetch = window.fetch.bind(window);
  const store = new Map(); // key -> { at, status, statusText, contentType, body }
  const inflight = new Map(); // key -> Promise<snapshot>

  const toResponse = (snap) =>
    new Response(snap.body, {
      status: snap.status,
      statusText: snap.statusText,
      headers: { "Content-Type": snap.contentType },
    });

  window.fetch = async (input, init = {}) => {
    try {
      const rawUrl = typeof input === "string" ? input : input instanceof URL ? input.href : null;
      if (!rawUrl) return nativeFetch(input, init);

      const url = new URL(rawUrl, window.location.origin);
      const isApi = url.origin === window.location.origin && url.pathname.startsWith("/api/");
      if (!isApi) return nativeFetch(input, init);

      const method = (init.method || "GET").toUpperCase();

      // Any write invalidates everything
      if (method !== "GET") {
        store.clear();
        inflight.clear();
        return nativeFetch(input, init);
      }

      if (init.cache === "no-store" || SKIP.some((p) => url.pathname.startsWith(p))) {
        return nativeFetch(input, init);
      }

      const key = url.pathname + url.search;
      const hit = store.get(key);
      if (hit && Date.now() - hit.at < TTL_MS) return toResponse(hit);

      let pending = inflight.get(key);
      if (!pending) {
        pending = nativeFetch(input, init)
          .then(async (res) => {
            const snap = {
              at: Date.now(),
              status: res.status,
              statusText: res.statusText,
              contentType: res.headers.get("content-type") || "application/json",
              body: await res.text(),
              ok: res.ok,
            };
            // Only keep successful responses, and only if no write happened meanwhile
            if (res.ok && inflight.get(key) === pending) store.set(key, snap);
            return snap;
          })
          .finally(() => {
            if (inflight.get(key) === pending) inflight.delete(key);
          });
        inflight.set(key, pending);
      }
      return toResponse(await pending);
    } catch (e) {
      return nativeFetch(input, init);
    }
  };
}
