// Wiring for the deal board: reads the board's state from the URL hash,
// renders from it, and writes the hash back when a control changes, so every
// board state (a search, a filter, the compare view) is a real address.

import { DEALS, CHECKED_AT } from './data.js';
import { filterDeals, sortDeals, groupByCompare, boardStats } from './filters.js';
import { renderGrid, renderStats, renderCount, renderCompare } from './render.js';

const grid = document.getElementById('deal-grid');
const statsBox = document.getElementById('stats');
const countLine = document.getElementById('count-line');
const compareBox = document.getElementById('compare-box');
const compareSection = document.getElementById('compare-section');
const searchInput = document.getElementById('search');
const categorySelect = document.getElementById('category');
const storeSelect = document.getElementById('store');
const discountSelect = document.getElementById('discount');
const signalSelect = document.getElementById('signal');
const sortSelect = document.getElementById('sort');

function readState() {
  const raw = location.hash.replace(/^#\/?/, '');
  const [path, queryString] = raw.split('?');
  const params = new URLSearchParams(queryString || '');
  const parts = path.split('/').filter(Boolean);
  const state = {
    view: 'board',
    query: params.get('q') || '',
    category: 'All',
    store: 'All',
    minDiscount: 0,
    signal: 'All',
    sort: 'best',
  };
  if (parts[0] === 'compare') state.view = 'compare';
  if (parts[0] === 'category' && parts[1]) state.category = decodeURIComponent(parts[1]);
  if (parts[0] === 'store' && parts[1]) state.store = decodeURIComponent(parts[1]);
  if (parts[0] === 'discount' && parts[1]) state.minDiscount = Number(parts[1]) || 0;
  if (parts[0] === 'search') state.query = params.get('q') || '';
  if (params.get('sort')) state.sort = params.get('sort');
  if (params.get('signal')) state.signal = params.get('signal');
  return state;
}

function writeState(state) {
  let path = '';
  if (state.view === 'compare') path = 'compare';
  else if (state.category !== 'All') path = `category/${encodeURIComponent(state.category)}`;
  else if (state.store !== 'All') path = `store/${encodeURIComponent(state.store)}`;
  else if (state.minDiscount > 0) path = `discount/${state.minDiscount}`;
  else if (state.query) path = 'search';
  const params = new URLSearchParams();
  if (state.query) params.set('q', state.query);
  if (state.signal !== 'All') params.set('signal', state.signal);
  if (state.sort !== 'best') params.set('sort', state.sort);
  const hash = '#/' + path + (params.toString() ? `?${params}` : '');
  if (location.hash !== hash) history.replaceState(null, '', hash);
}

function fillSelect(select, values) {
  for (const value of values) {
    const option = document.createElement('option');
    option.value = value;
    option.textContent = value;
    select.appendChild(option);
  }
}

function render() {
  const state = readState();
  searchInput.value = state.query;
  categorySelect.value = state.category;
  storeSelect.value = state.store;
  discountSelect.value = String(state.minDiscount);
  signalSelect.value = state.signal;
  sortSelect.value = state.sort;

  renderStats(statsBox, boardStats(DEALS));

  if (state.view === 'compare') {
    compareSection.hidden = false;
    grid.hidden = true;
    countLine.textContent = 'Same product, two stores — the cheaper one wins.';
    renderCompare(compareBox, groupByCompare(DEALS));
    return;
  }
  compareSection.hidden = true;
  grid.hidden = false;
  const filtered = filterDeals(DEALS, state);
  renderGrid(grid, sortDeals(filtered, state.sort));
  renderCount(countLine, filtered.length, DEALS.length);
}

fillSelect(categorySelect, ['All', ...new Set(DEALS.map((d) => d.category))].sort());
fillSelect(storeSelect, ['All', ...new Set(DEALS.map((d) => d.store))].sort());

searchInput.addEventListener('input', () => {
  const state = readState();
  state.query = searchInput.value;
  state.view = 'board';
  writeState(state);
  render();
});
categorySelect.addEventListener('change', () => {
  const state = readState();
  state.category = categorySelect.value;
  state.view = 'board';
  writeState(state);
  render();
});
storeSelect.addEventListener('change', () => {
  const state = readState();
  state.store = storeSelect.value;
  state.view = 'board';
  writeState(state);
  render();
});
discountSelect.addEventListener('change', () => {
  const state = readState();
  state.minDiscount = Number(discountSelect.value);
  state.view = 'board';
  writeState(state);
  render();
});
signalSelect.addEventListener('change', () => {
  const state = readState();
  state.signal = signalSelect.value;
  state.view = 'board';
  writeState(state);
  render();
});
sortSelect.addEventListener('change', () => {
  const state = readState();
  state.sort = sortSelect.value;
  state.view = 'board';
  writeState(state);
  render();
});

document.getElementById('checked-line').textContent =
  `All prices checked ${new Date(CHECKED_AT).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })} — Black Friday. Prices move fast; the store's page is the final word.`;

window.addEventListener('hashchange', render);
render();
