// Per-device preferences and lists (localStorage, wrapped so private mode never breaks the app).
// When accounts arrive, this module is the single place that syncs to the cloud.
const KEY = 'nsp:';

function read(k, fallback) {
  try { const v = localStorage.getItem(KEY + k); return v == null ? fallback : JSON.parse(v); } catch { return fallback; }
}
function write(k, v) { try { localStorage.setItem(KEY + k, JSON.stringify(v)); return true; } catch { return false; } }

const listeners = new Set();
export const onChange = (fn) => listeners.add(fn);
const emit = (k) => listeners.forEach((fn) => fn(k));

export const store = {
  get: read,
  set(k, v) { write(k, v); emit(k); },
  // Like set, but reports failure (quota, private mode) so callers holding research data can warn the user.
  save(k, v) { const ok = write(k, v); if (ok) emit(k); return ok; },

  // Favourites: ids like "score:gcs", "guideline:btf-tbi-2016", "article:12345"
  isFav: (id) => read('favs', []).includes(id),
  toggleFav(id) {
    const f = read('favs', []); const i = f.indexOf(id);
    if (i >= 0) f.splice(i, 1); else f.unshift(id);
    this.set('favs', f); return i < 0;
  },
  favs: () => read('favs', []),

  // Recently opened, most recent first, capped
  touch(id) { const r = read('recent', []).filter((x) => x !== id); r.unshift(id); this.set('recent', r.slice(0, 20)); },
  recent: () => read('recent', []),

  // Saved articles keep their metadata so they work offline
  savedArticles: () => read('articles', {}),
  saveArticle(a) { const s = read('articles', {}); s[a.pmid] = { ...a, savedAt: Date.now() }; this.set('articles', s); },
  unsaveArticle(pmid) { const s = read('articles', {}); delete s[pmid]; this.set('articles', s); },

  // Literature alerts: saved PubMed searches with a last-checked date
  alerts: () => read('alerts', null),
  setAlerts(a) { this.set('alerts', a); },
};
