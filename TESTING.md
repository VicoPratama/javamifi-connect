# Testing

## Run

```bash
npm run lint
npm run typecheck
npm test
npm run build && npm run test:e2e
```

The browser tests use your installed Google Chrome. They start two production servers on ports 3100 and 3101 with new embedded databases in `.data-e2e/` and random credentials, and they switch off any hosted service from `.env.local`. The second server has every integration broken on purpose. Both servers use the internet for country data and exchange rates.

By default a small stand-in answers for n8n. To test a real n8n with both workflows active:

```bash
E2E_N8N_URL=http://localhost:5678/webhook E2E_N8N_SECRET=your-secret npm run test:e2e
```

## Last run: 25 December 2026, Windows 11, Node.js, Chrome

| Check | Result |
|---|---|
| ESLint, TypeScript, production build | Pass |
| Unit and database tests | 62 passed |
| Browser tests, with the n8n stand-in | 68 passed |
| Browser tests with a real local n8n 2.14.2 | 61 passed earlier the same day, before the map, photo, assistant form, rupiah and redesign changes |

## Map performance

Production build, headless Chrome, 1880 by 920 pixels, CPU slowed 4 times, measured on one computer.

| Map on screen | Before | After |
|---|---|---|
| Frames per second | 31 | 143 |
| Frames slower than 34 ms, in 3.5 seconds | 41 | 0 |
| Homepage download | 698 KB | 775 KB, with sharper photos and the globe |

A later run on the same computer showed 93 frames per second for the map and 93 for an empty page, so the browser was the limit, again with no slow frames.

The homepage globe, on the same computer:

| | Normal speed | CPU slowed 4 times |
|---|---|---|
| At rest | 144 frames per second | 144 |
| Turning to a new destination | 144, no slow frames | 76, with 8 slow frames in 2 seconds |

On a slow device the globe stops swaying and turns with simpler coastlines. It stops completely off screen, when paused, and for visitors who prefer reduced motion.

## What is covered

| Area | Checks |
|---|---|
| Customer | Trip planner totals, turning and choosing on the globe, configure, coupon, validation, checkout, pay, decline and retry, track, cart persistence, search, filters, assistant |
| Map | Click, hover, keyboard, zoom, drag, region filter, reset, touch, reduced motion |
| CMS | Visitor and customer refused, forged session refused, sign-in, product create/edit/delete seen in the store, destination, category, FAQ and footer edits, fulfilment, uploads |
| Payments | Simulator outcomes, forged signature, wrong amount, duplicate and late notifications, no manual payment status |
| n8n | Success with execution ID, wrong secret, invalid payload, unreachable, retry, a 200 without confirmation |
| Country API | Live source, and an outage where the page still sells |
| Database | Migrations and seed, moving a dollar database to rupiah, stock reservation and return, idempotency, access rules by role, rate limit |
| Quality | 11 store pages and 9 CMS pages in both themes: sideways scroll, axe WCAG 2.1 A and AA rules. Store pages also: images, links, browser errors, at 1440, 1280, 768, 390 and 375 pixels |

The order, payment and automation services are also tested through `postgres.js`, the driver used for Supabase, and `npm run db:setup` was run twice over the same protocol.

## Checked by hand on live accounts, 25 December 2026

- **Supabase:** `db:setup`, `admin:create`, administrator sign-in, catalogue and orders.
- **Midtrans Sandbox:** one card payment, from checkout to a paid order through the status API.
- **n8n Cloud:** both workflows confirmed a real order, and refused a wrong secret and an invalid payload.
- **Vercel, with everything connected:** one card payment on the live site. The Midtrans notification marked the order as paid, and both n8n workflows confirmed it on the first attempt. The simulator, a forged notification and the admin API without a login were refused.
- **Speed on Vercel:** about 100 page requests from Indonesia took 0.3 to 1.1 seconds. One request to the homepage timed out after 30 seconds. It did not happen again, and the cause is not known.

## Not tested

These need accounts that were not available. The code exists, but nobody has seen it work against the real service.

| Item | What was checked instead |
|---|---|
| Customer sign-up on Supabase | Sign-up with the embedded database |
| Supabase Storage uploads | Uploads with the embedded database |
| REST Countries v5 with a key | Its outage path. Live data came from countries.dev |
| AI mode of the assistant | The rule-based mode and fallback |
| Email from n8n | Off by default, and reported as skipped |
| Safari, Firefox and physical phones | Chrome with phone emulation |

Automated accessibility checks do not replace a test with a screen reader.
