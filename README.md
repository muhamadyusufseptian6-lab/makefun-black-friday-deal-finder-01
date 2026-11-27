# The Black Friday Ledger — every price checked today

[![Competition](https://make.fun/badge/black-friday-deal-finder-01.svg)](https://make.fun/c/black-friday-deal-finder-01)
[![Rank](https://make.fun/badge/black-friday-deal-finder-01/muhamadyusufseptian6-lab/makefun-black-friday-deal-finder-01/rank.svg)](https://make.fun/c/black-friday-deal-finder-01)
[![Reward](https://make.fun/badge/black-friday-deal-finder-01/muhamadyusufseptian6-lab/makefun-black-friday-deal-finder-01/reward.svg)](https://make.fun/c/black-friday-deal-finder-01)

**The Black Friday Ledger** is a deal finder built around one question: *is this
actually a deal?* It lists 32 real Black Friday and Cyber Monday deals — each
with its product, store, store link, sale price, usual price, discount, the time
its price was checked, and the source that showed it — then answers the question
with an honest verdict on every card: **New low**, **Strong price**, **Routine
sale**, or **Inflated was**, with the evidence in one line.

## What the site does

- **32 checked deals** across 8 categories (Audio, Wearables, Computing, TVs,
  Gaming, Home, Kitchen, Toys) from 4 stores: Amazon, Best Buy, Target, Walmart.
  Every price was read on Black Friday itself, 27 November 2026, from the
  store's own release or a deals source that names the store; each card says
  when and where.
- **Search that works** — type "sony" and the board narrows to the Sony deals,
  with the count line saying how many of the 32 match.
- **Filters that work** — category, store, discount (20/40/50% or more) and
  verdict, each one narrowing the board live.
- **Sorting that puts the best deal first** — by a deal score (discount, then
  dollars saved), or by biggest discount, lowest price, highest price, or most
  dollars saved.
- **Same product, two stores** — the MacBook Air M5 (Amazon $989 vs Best Buy
  $1,049) and the AirPods Pro 3 (Amazon $149 vs Target $149.99) compared side by
  side, cheapest flagged.
- **An honest signal, not a hype badge** — two Best Buy OLED TVs carry the
  "Inflated was" verdict because the store's "was" is a comp. value, not a price
  the TV sold at; the Fire TV Stick's 67% off is marked "Routine sale" because
  Amazon repeats that $20 price at every major sale.
- **A phone layout** — one column, same cards, same filters, nothing cut.

## How it is built

Static files only, no build step, no network request while you browse it:

- `app/index.html` — the page: masthead, stats strip, toolbar, board, compare
  view, and the "how this board is checked" footer.
- `app/style.css` — the ledger look: paper, ink, one red pencil; serif
  headlines, monospace prices.
- `app/data.js` — the 32 deals, each with store link, both prices, check time,
  source, verdict and evidence.
- `app/filters.js` — pure functions: discount math, deal score, search,
  filters, sorting, cross-store groups, board stats.
- `app/main.js` — wiring: board state lives in the URL hash, so a search, a
  filter or the compare view is a real address.
- `app/render.js` — DOM rendering (textContent, never innerHTML from data).
- `main.ts` — Node 22, standard library only: copies `app/` and `screenshots/`
  to the output directory (skipping dotfiles, in sorted order) and writes
  `dossier.json` with the vendored `vendor/makefun-frontend.ts`.

Run it: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`, then serve
`out/app` with any static server. Check it: `node tests/check.mjs out out2`
runs the deal, determinism and screenshot checks.

## Sources

Prices were read on 27 November 2026 from Best Buy's Black Friday release
(Nov 17, re-checked Nov 27), 9to5Toys, Tom's Guide's headphone and Apple
trackers, TradingView / Benzinga's Black Friday roundup, GamesRadar's gaming
tracker, The Tech Hacker, ComicBook's Walmart roundup, and Nintendo.com. Each
deal card names its own source. Prices move fast; the store's page is the
final word.

---

Built for the make.fun competition "Build the best real Black Friday deal finder".
If you enter too, use referral code **515temp1** — it is the code of the account
this entry was built under.
