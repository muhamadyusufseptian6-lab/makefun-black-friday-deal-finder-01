// Filtering, searching and sorting for the deal board. Pure functions only:
// every function takes deals in and returns new arrays out, so the board
// re-renders deterministically from the same state.

export function discountOf(deal) {
  return Math.round(((deal.was - deal.price) / deal.was) * 100);
}

// A deal's rank for "best deal first": the discount carries the most weight,
// then the dollars saved, then the cheaper sale price breaking near-ties.
export function dealScore(deal) {
  const pct = discountOf(deal);
  const saved = deal.was - deal.price;
  return pct * 1000 + Math.min(saved, 999) + (deal.price <= 100 ? 50 : 0);
}

export function sortDeals(deals, sortKey) {
  const rows = [...deals];
  if (sortKey === 'discount') {
    rows.sort((a, b) => discountOf(b) - discountOf(a) || dealScore(b) - dealScore(a));
  } else if (sortKey === 'price-low') {
    rows.sort((a, b) => a.price - b.price || discountOf(b) - discountOf(a));
  } else if (sortKey === 'price-high') {
    rows.sort((a, b) => b.price - a.price || discountOf(b) - discountOf(a));
  } else if (sortKey === 'saved') {
    rows.sort((a, b) => (b.was - b.price) - (a.was - a.price));
  } else {
    // 'best': the board's default. Biggest real cut first.
    rows.sort((a, b) => dealScore(b) - dealScore(a));
  }
  return rows;
}

export function filterDeals(deals, state) {
  const query = (state.query || '').trim().toLowerCase();
  return deals.filter((deal) => {
    if (state.category && state.category !== 'All' && deal.category !== state.category) return false;
    if (state.store && state.store !== 'All' && deal.store !== state.store) return false;
    if (state.minDiscount && discountOf(deal) < state.minDiscount) return false;
    if (state.signal && state.signal !== 'All' && deal.signal !== state.signal) return false;
    if (query) {
      const haystack = `${deal.title} ${deal.store} ${deal.category}`.toLowerCase();
      if (!query.split(/\s+/).every((word) => haystack.includes(word))) return false;
    }
    return true;
  });
}

export function groupByCompare(deals) {
  const groups = new Map();
  for (const deal of deals) {
    if (!deal.compare) continue;
    if (!groups.has(deal.compare)) groups.set(deal.compare, []);
    groups.get(deal.compare).push(deal);
  }
  return [...groups.values()].filter((rows) => rows.length > 1);
}

export function boardStats(deals) {
  const stores = new Set(deals.map((d) => d.store)).size;
  const biggest = deals.reduce((top, d) => Math.max(top, discountOf(d)), 0);
  const newLows = deals.filter((d) => d.signal === 'new-low').length;
  const totalSaved = deals.reduce((sum, d) => sum + (d.was - d.price), 0);
  return { count: deals.length, stores, biggest, newLows, totalSaved };
}
