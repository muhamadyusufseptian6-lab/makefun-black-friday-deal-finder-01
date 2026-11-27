// DOM rendering for the deal board. Builds every visible node with the DOM
// API (textContent, never innerHTML from data) so a deal's own text can never
// become markup. One job: turn deals + state into nodes.

import { discountOf } from './filters.js';

export function money(n) {
  const cents = Number.isInteger(n) ? 0 : 2;
  return '$' + n.toLocaleString('en-US', { minimumFractionDigits: cents, maximumFractionDigits: 2 });
}

export const SIGNAL_LABEL = {
  'new-low': 'NEW LOW',
  strong: 'STRONG PRICE',
  routine: 'ROUTINE SALE',
  inflated: 'INFLATED WAS',
};

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = text;
  return node;
}

export function renderDealCard(deal) {
  const card = el('article', `deal signal-${deal.signal}`);
  card.setAttribute('data-id', deal.id);

  const top = el('div', 'deal-top');
  top.appendChild(el('span', 'deal-category', deal.category));
  top.appendChild(el('span', 'deal-store', deal.store));
  card.appendChild(top);

  card.appendChild(el('h3', 'deal-title', deal.title));

  const prices = el('div', 'deal-prices');
  prices.appendChild(el('span', 'deal-now', money(deal.price)));
  const was = el('span', 'deal-was', money(deal.was));
  prices.appendChild(was);
  prices.appendChild(el('span', 'deal-off', `-${discountOf(deal)}%`));
  card.appendChild(prices);

  const verdict = el('p', 'deal-verdict');
  verdict.appendChild(el('span', 'signal-chip', SIGNAL_LABEL[deal.signal]));
  verdict.appendChild(document.createTextNode(' ' + deal.evidence));
  card.appendChild(verdict);

  const meta = el('p', 'deal-meta');
  const checked = new Date(deal.checked);
  meta.textContent = `Checked ${checked.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} ${checked.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: false })} UTC · ${deal.source}`;
  card.appendChild(meta);

  const link = el('a', 'deal-link', `View at ${deal.store}`);
  link.setAttribute('href', deal.url);
  link.setAttribute('target', '_blank');
  link.setAttribute('rel', 'noopener');
  card.appendChild(link);

  return card;
}

export function renderGrid(container, deals) {
  container.replaceChildren();
  if (deals.length === 0) {
    const empty = el('p', 'empty', 'No deals match those filters. Clear the search or lower the discount bar.');
    container.appendChild(empty);
    return;
  }
  for (const deal of deals) container.appendChild(renderDealCard(deal));
}

export function renderStats(container, stats) {
  container.replaceChildren();
  const items = [
    [`${stats.count}`, 'deals checked'],
    [`${stats.stores}`, 'stores'],
    [`${stats.biggest}%`, 'biggest cut'],
    [`${stats.newLows}`, 'new low'],
    [money(Math.round(stats.totalSaved)), 'saved in all'],
  ];
  for (const [num, label] of items) {
    const cell = el('div', 'stat');
    cell.appendChild(el('span', 'stat-num', num));
    cell.appendChild(el('span', 'stat-label', label));
    container.appendChild(cell);
  }
}

export function renderCount(container, shown, total) {
  container.textContent = total === shown
    ? `Showing all ${total} deals, best first`
    : `Showing ${shown} of ${total} deals`;
}

export function renderCompare(container, groups) {
  container.replaceChildren();
  if (groups.length === 0) {
    container.appendChild(el('p', 'empty', 'No product on this board is listed at two stores.'));
    return;
  }
  for (const rows of groups) {
    const sorted = [...rows].sort((a, b) => a.price - b.price);
    const cheapest = sorted[0];
    const box = el('section', 'compare-box');
    box.appendChild(el('h3', 'compare-title', sorted[0].title));
    const table = el('div', 'compare-rows');
    for (const deal of sorted) {
      const row = el('div', 'compare-row');
      row.appendChild(el('span', 'compare-store', deal.store));
      row.appendChild(el('span', 'compare-price', money(deal.price)));
      row.appendChild(el('span', 'compare-was', `was ${money(deal.was)}`));
      row.appendChild(el('span', 'compare-off', `-${discountOf(deal)}%`));
      if (deal === cheapest) row.appendChild(el('span', 'compare-best', 'cheapest'));
      const link = el('a', 'compare-link', 'View');
      link.setAttribute('href', deal.url);
      link.setAttribute('target', '_blank');
      link.setAttribute('rel', 'noopener');
      row.appendChild(link);
      table.appendChild(row);
    }
    box.appendChild(table);
    const note = el('p', 'compare-note');
    note.textContent = `Same product, ${rows.length} stores. Cheapest today: ${cheapest.store} at ${money(cheapest.price)}.`;
    box.appendChild(note);
    container.appendChild(box);
  }
}
