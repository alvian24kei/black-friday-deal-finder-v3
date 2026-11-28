// Deal Beacon v3 — rendering.
//
// Everything the shopper sees is built here: the hero strip of the five
// best-ever deals, the cross-store comparison cards, the deal grid and
// the per-deal detail page. Cards are dense on purpose: at a glance each
// one shows the product, the store, the sale price, the usual price, the
// discount, the verdict, where the price was read and when.

import { discountPct, money, saving, VERDICT_LABELS } from "./verdicts.js";

const $ = (id) => document.getElementById(id);

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function cardHtml(deal, savedModule) {
  const pct = discountPct(deal);
  const saved = savedModule.isSaved(deal.id);
  return `<article class="card">
    <div class="card-top">
      <span class="store-badge">${escapeHtml(deal.store)}</span>
      <span class="discount-badge">-${pct}%</span>
    </div>
    <h3><a href="#/deal/${deal.id}">${escapeHtml(deal.title)}</a></h3>
    <div class="price-row">
      <span class="price">${money(deal.price)}</span>
      <span class="was">${money(deal.was)}</span>
      <span class="save-amount">save ${money(saving(deal))}</span>
    </div>
    <span class="verdict ${deal.verdict}">${VERDICT_LABELS[deal.verdict]}</span>
    <p class="note">${escapeHtml(deal.note)}</p>
    <p class="source">Checked 28 Nov 2026 · ${escapeHtml(deal.source)}</p>
    <div class="card-actions">
      <a class="view-store" href="${escapeHtml(deal.url)}" target="_blank" rel="noopener">View at ${escapeHtml(deal.store)}</a>
      <button class="save-btn" type="button" data-save="${deal.id}" aria-pressed="${saved}">${saved ? "Saved ✓" : "Save"}</button>
    </div>
  </article>`;
}

function wireSaveButtons(container, savedModule, rerender) {
  for (const button of container.querySelectorAll("[data-save]")) {
    button.addEventListener("click", () => {
      savedModule.toggleSaved(button.getAttribute("data-save"));
      rerender();
    });
  }
}

function heroHtml(state) {
  const best = [...state.deals]
    .filter((deal) => deal.verdict === "best")
    .sort((a, b) => saving(b) - saving(a))
    .slice(0, 5);
  const cards = best
    .map(
      (deal, i) => `<a class="hero-card" href="#/deal/${deal.id}">
      <span class="hero-rank">Best ever · #${i + 1}</span>
      <span class="hero-title">${escapeHtml(deal.title)}</span>
      <span class="hero-price">${money(deal.price)}<s>${money(deal.was)}</s></span><br>
      <span class="hero-store">${escapeHtml(deal.store)} · </span><span class="hero-save">save ${money(saving(deal))}</span>
    </a>`,
    )
    .join("");
  return `<h2>Best ever deals — <span>lowest prices of the sale</span></h2><div class="hero-strip">${cards}</div>`;
}

function compareHtml(state) {
  const groups = Object.values(state.compareGroups);
  const cards = groups
    .map((group) => {
      const rows = group.dealIds
        .map((id) => state.deals.find((d) => d.id === id))
        .filter(Boolean)
        .map((deal) => {
          const cheapest = Math.min(...group.dealIds.map((id) => {
            const found = state.deals.find((d) => d.id === id);
            return found ? found.price : Infinity;
          }));
          const winner = deal.price === cheapest ? ' <span class="winner">cheapest</span>' : "";
          return `<div class="compare-row"><span class="store">${escapeHtml(deal.store)}</span><span>${money(deal.price)}${winner}</span></div>`;
        })
        .join("");
      return `<div class="compare-card"><h3>${escapeHtml(group.label)}</h3>${rows}</div>`;
    })
    .join("");
  return `<h2>Same product, two stores — which is cheaper?</h2><div class="compare-list">${cards}</div>`;
}

export function renderHome(visible, state, savedModule, options) {
  const detail = $("detail");
  detail.hidden = true;
  detail.innerHTML = "";
  $("hero").innerHTML = heroHtml(state);
  $("compare").innerHTML = compareHtml(state);

  const totalSaving = state.deals.reduce((sum, deal) => sum + saving(deal), 0);
  const bestCount = state.deals.filter((deal) => deal.verdict === "best").length;
  $("stats").innerHTML =
    `<strong>${visible.length}</strong> of <strong>${state.deals.length}</strong> deals · ` +
    `<strong>${state.stores.length}</strong> stores · ` +
    `<strong>${money(totalSaving)}</strong> total savings if you bought them all · ` +
    `<strong>${bestCount}</strong> best-ever prices · Checked Sat 28 Nov 2026`;

  const grid = $("grid");
  grid.innerHTML = visible.map((deal) => cardHtml(deal, savedModule)).join("");
  $("empty").hidden = visible.length > 0;
  wireSaveButtons(grid, savedModule, () => {
    // Re-rendering the grid keeps the save state honest without a reload.
    const event = new Event("hashchange");
    window.dispatchEvent(event);
  });
}

export function renderDetail(deal, state, savedModule) {
  const detail = $("detail");
  $("hero").innerHTML = "";
  $("compare").innerHTML = "";
  $("grid").innerHTML = "";
  $("stats").innerHTML = "";
  $("empty").hidden = true;

  if (!deal) {
    detail.hidden = false;
    detail.innerHTML = `<p class="back"><a href="#/">← Back to all deals</a></p><h2>Deal not found</h2><p>That deal is not in this finder.</p>`;
    return;
  }

  const pct = discountPct(deal);
  const compare = deal.compare ? state.compareGroups[deal.compare] : null;
  const compareRows = compare
    ? `<dt>Same product elsewhere</dt><dd>${compare.dealIds
        .map((id) => {
          const other = state.deals.find((d) => d.id === id);
          return other ? `${escapeHtml(other.store)}: ${money(other.price)}` : "";
        })
        .filter(Boolean)
        .join(" · ")}</dd>`
    : "";
  const saved = savedModule.isSaved(deal.id);

  detail.hidden = false;
  detail.innerHTML = `
    <p class="back"><a href="#/">← Back to all deals</a></p>
    <h2>${escapeHtml(deal.title)}</h2>
    <div class="price-row">
      <span class="price">${money(deal.price)}</span>
      <span class="was">${money(deal.was)}</span>
      <span class="save-amount">save ${money(saving(deal))} (−${pct}%)</span>
      <span class="verdict ${deal.verdict}">${VERDICT_LABELS[deal.verdict]}</span>
    </div>
    <dl>
      <dt>Store</dt><dd>${escapeHtml(deal.store)}</dd>
      <dt>Category</dt><dd>${escapeHtml(deal.category)}</dd>
      <dt>Checked</dt><dd>28 Nov 2026, ${escapeHtml(deal.source)}</dd>
      <dt>Store link</dt><dd><a href="${escapeHtml(deal.url)}" target="_blank" rel="noopener">Open at ${escapeHtml(deal.store)} ↗</a></dd>
      ${compareRows}
    </dl>
    <p class="detail-note">${escapeHtml(deal.note)}</p>
    <div class="card-actions">
      <a class="view-store" href="${escapeHtml(deal.url)}" target="_blank" rel="noopener">View at ${escapeHtml(deal.store)}</a>
      <button class="save-btn" type="button" data-save="${deal.id}" aria-pressed="${saved}">${saved ? "Saved ✓" : "Save"}</button>
    </div>`;
  wireSaveButtons(detail, savedModule, () => {
    const event = new Event("hashchange");
    window.dispatchEvent(event);
  });
}
