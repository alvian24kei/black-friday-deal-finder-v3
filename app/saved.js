// Deal Beacon v3 — the saved-deals list.
//
// Saved deals live in localStorage under one key, so a shopper's picks
// survive a reload and never leave their browser. Nothing here touches
// the network.

const KEY = "deal-beacon-v3:saved";

export function loadSaved() {
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((id) => typeof id === "string") : [];
  } catch {
    return [];
  }
}

export function isSaved(id) {
  return loadSaved().includes(id);
}

export function toggleSaved(id) {
  const saved = loadSaved();
  const at = saved.indexOf(id);
  if (at === -1) saved.push(id);
  else saved.splice(at, 1);
  try {
    localStorage.setItem(KEY, JSON.stringify(saved));
  } catch {
    // A browser that refuses storage just loses the save; the page keeps working.
  }
  return saved;
}
