// Deal Beacon v3 — the entry point.
//
// The entry point is deliberately small: it wires the toolbar and the
// hash routes, then loads the deals and the views with dynamic import(),
// so the first load is only this file plus the shell and the stylesheet.
// The deals themselves arrive a moment later and the grid renders then.
// Nothing is imported statically from the deal catalogue on purpose:
// a static import would pull all 117 deals into the first load.

const state = {
  deals: [],
  categories: [],
  stores: [],
  compareGroups: {},
  query: "",
  category: "All",
  store: "All stores",
  minDiscount: 0,
  sort: "best",
  savedOnly: false,
};

const $ = (id) => document.getElementById(id);

function readHash() {
  const raw = location.hash.replace(/^#\/?/, "");
  const [page, param] = raw.split("/");
  return { page: page || "", param: param ? decodeURIComponent(param) : "" };
}

async function boot() {
  const data = await import("./catalog.js");
  const views = await import("./views.js");
  const filters = await import("./filters.js");
  const saved = await import("./saved.js");

  state.deals = data.deals;
  state.categories = data.CATEGORIES;
  state.stores = data.STORES;
  state.compareGroups = data.COMPARE_GROUPS;

  $("checked-badge").textContent = data.CHECKED_LABEL;

  const storeSelect = $("store-filter");
  for (const store of ["All stores", ...state.stores]) {
    const option = document.createElement("option");
    option.value = store;
    option.textContent = store;
    storeSelect.appendChild(option);
  }

  const pills = $("category-pills");
  for (const category of ["All", ...state.categories]) {
    const pill = document.createElement("button");
    pill.type = "button";
    pill.className = "pill";
    pill.textContent = category === "All" ? "All categories" : category;
    pill.setAttribute("aria-pressed", category === state.category ? "true" : "false");
    pill.addEventListener("click", () => {
      state.category = category;
      for (const other of pills.children) {
        other.setAttribute("aria-pressed", other === pill ? "true" : "false");
      }
      render();
    });
    pills.appendChild(pill);
  }

  $("search").addEventListener("input", (event) => {
    state.query = event.target.value;
    render();
  });
  storeSelect.addEventListener("change", (event) => {
    state.store = event.target.value;
    render();
  });
  $("discount-filter").addEventListener("change", (event) => {
    state.minDiscount = Number(event.target.value);
    render();
  });
  $("sort-select").addEventListener("change", (event) => {
    state.sort = event.target.value;
    render();
  });
  $("saved-toggle").addEventListener("click", (event) => {
    state.savedOnly = !state.savedOnly;
    event.currentTarget.setAttribute("aria-pressed", String(state.savedOnly));
    event.currentTarget.textContent = state.savedOnly ? "Saved only ✓" : "Saved only";
    render();
  });

  function render() {
    const { page, param } = readHash();
    if (page === "category" && state.categories.includes(param)) {
      state.category = param;
      for (const pill of pills.children) {
        const label = pill.textContent === "All categories" ? "All" : pill.textContent;
        pill.setAttribute("aria-pressed", label === param ? "true" : "false");
      }
    }
    const visible = filters.applyFilters(state);
    if (page === "deal") {
      const deal = state.deals.find((d) => d.id === param);
      views.renderDetail(deal, state, saved);
    } else if (page === "saved") {
      views.renderHome(visible, state, saved, { savedPage: true });
    } else {
      views.renderHome(visible, state, saved, {});
    }
  }

  window.addEventListener("hashchange", render);
  render();
}

boot();
