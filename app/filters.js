// Deal Beacon v3 — filtering and sorting.
//
// One pure function: given the toolbar state, return the deals to show.
// Search matches the title, store and category. The "best deals first"
// sort puts best-ever verdicts first, then the biggest dollar saving,
// so the strongest bargains sit at the top of the grid.

import { discountPct, saving, verdictRank } from "./verdicts.js";

export function applyFilters(state) {
  const query = state.query.trim().toLowerCase();
  let list = state.deals.filter((deal) => {
    if (state.category !== "All" && deal.category !== state.category) return false;
    if (state.store !== "All stores" && deal.store !== state.store) return false;
    if (discountPct(deal) < state.minDiscount) return false;
    if (query) {
      const haystack = `${deal.title} ${deal.store} ${deal.category}`.toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });
  if (state.savedOnly) {
    const saved = new Set(JSON.parse(localStorage.getItem("deal-beacon-v3:saved") || "[]"));
    list = list.filter((deal) => saved.has(deal.id));
  }
  const sorted = [...list];
  switch (state.sort) {
    case "discount":
      sorted.sort((a, b) => discountPct(b) - discountPct(a));
      break;
    case "saving":
      sorted.sort((a, b) => saving(b) - saving(a));
      break;
    case "price-asc":
      sorted.sort((a, b) => a.price - b.price);
      break;
    case "price-desc":
      sorted.sort((a, b) => b.price - a.price);
      break;
    case "best":
    default:
      sorted.sort((a, b) => verdictRank(a) - verdictRank(b) || saving(b) - saving(a));
      break;
  }
  return sorted;
}
