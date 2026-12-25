# JavaMifi Connect

**Your World. Your Connection.** A travel connectivity store for eSIM, Pocket WiFi and Travel SIM plans, with an interactive destination map, checkout, order tracking, a travel assistant and a CMS.

> **Demonstration project** built for a technical assessment. Plans, prices, networks, stock and quotes are sample data, not JavaMifi's real offer. See [Demo disclosure](#demo-disclosure).

**Live demo:** [javamifi-connect.vercel.app](https://javamifi-connect.vercel.app). No account is needed to buy. Payment runs in Midtrans Sandbox, so use the test card `4811 1111 1111 1114`, any future date, CVV `123` and OTP `112233`. No real money moves.

![Homepage](docs/screenshots/home.png)

| Map, dark theme | CMS |
|---|---|
| ![Map](docs/screenshots/map.png) | ![Dashboard](docs/screenshots/admin.png) |

## Assessment requirements

| Requirement | Where it is met |
|---|---|
| Website and CMS | The store, and the CMS at `/admin` |
| API connection | Live country data from an [external API](#external-api-country-data), and an [internal REST API](API_DOCUMENTATION.md) |
| Payment gateway | [Midtrans Snap](#payments) in Sandbox, with a simulator when no key is set |
| Automation with n8n | [Two workflows](#n8n-automation), for new orders and confirmed payments |
| Modern frontend | Next.js, React and TypeScript |
| Backend without Firebase | Next.js route handlers and a service layer, on PostgreSQL (Supabase) |
| Structure and modules | [Architecture](#architecture), with diagrams and decisions in [ARCHITECTURE.md](ARCHITECTURE.md) |

## Quick start

You need Node.js 22 or newer. Nothing else: no database, account or API key.

```bash
git clone https://github.com/VicoPratama/javamifi-connect.git
cd javamifi-connect
npm install
cp .env.example .env.local      # then set ADMIN_EMAIL and ADMIN_PASSWORD (10+ characters)
npm run dev                     # http://localhost:3000
```

The first request creates an embedded PostgreSQL database in `.data/`, loads the catalogue and creates your administrator. The CMS is at `/admin`.

## Product concept

Travelers think in trips, not in gigabytes. So the store starts from the destination: pick a country on the map or in search, see what works there, size the plan with the calculator or the assistant, pay, and follow the order. The colours are the JavaMifi brand: cyan, yellow and midnight. The layout is its own. The first screen is a trip planner: choose how many people, where and for how long, and it totals eSIM, Travel SIM and Pocket WiFi for the whole group in rupiah, cheapest first. Beside it is a globe you can turn: choosing a place, on the globe or in the list, flies there from Jakarta. Text on cyan and yellow is always dark, because white on that cyan is too faint to read comfortably.

## Features

| Area | What it does |
|---|---|
| Store | Homepage with a trip planner, destinations, catalogue with URL filters, plan configurator, data calculator, cart, coupons |
| Checkout | Traveler form, server-side pricing, Midtrans Snap or a labelled simulator, result page, retry |
| Tracking | Order lookup by reference and email, timeline, activation steps |
| Map | Real geography, animated routes, zoom, drag, touch, keyboard, region filters |
| Assistant | Recommends real catalogue plans. Rule-based, or AI-assisted with an API key |
| CMS | Dashboard, products, destinations, categories, orders, payments, content, automation |
| Everywhere | Light and dark themes, phone to desktop, reduced motion, keyboard access |

## Technology

Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, shadcn/ui conventions on Radix, Framer Motion, Lucide, Zod, PostgreSQL on Supabase (or embedded PGlite), Supabase Auth and Storage, Midtrans Snap, n8n, the Claude API (optional), Vitest and Playwright.

## Architecture

Pages and route handlers call a service layer, which is the only code that talks to the database and to outside services. Diagrams and decisions are in [ARCHITECTURE.md](ARCHITECTURE.md).

```text
automation/          n8n workflows, ready to import
public/              images and flags
scripts/             database setup and admin creation for Supabase
src/app/             pages, (storefront) (checkout) admin, and api/ route handlers
src/components/      UI by area, connectivity-map/ holds the map
src/services/        business logic: catalog, pricing, orders, payments, automation, admin
src/lib/             database, auth, validation, payment and external API clients
supabase/            migrations, seed data, local bootstrap
tests/               unit, database and end-to-end tests
```

## Database

SQL migrations are in [`supabase/migrations`](supabase/migrations).

| Tables | Purpose |
|---|---|
| `profiles` | Users and their role |
| `categories`, `destinations`, `products`, `product_destinations`, `product_variants`, `coupons` | Catalogue |
| `orders`, `order_items`, `order_events` | Orders with a copy of what was bought, and their timeline |
| `payments`, `payment_events` | Transactions and every notification received |
| `automation_events` | Each n8n delivery and its result |
| `banners`, `faqs`, `site_content` | Editable content |
| `rate_limits` | Shared request limits |

Row Level Security is on for every table. Administrators can change fulfilment, but no client role has permission to write `payment_status`.

## API

Responses have the form `{ "data": …, "error": null }`. All endpoints are in [API_DOCUMENTATION.md](API_DOCUMENTATION.md).

## External API: country data

Destination pages show the capital, currency and region from a live source.

1. **REST Countries v5** when `REST_COUNTRIES_API_KEY` is set. The free, keyless v3.1 API named in many tutorials has been shut down.
2. **countries.dev**, which needs no key. This is the default.
3. The last good answer, then the store's own catalogue fields.

The source is named on the page. What can be bought always comes from the store's database, so an outage never stops sales. Set `COUNTRIES_API_DISABLED=true` to see the fallback.

## Payments

All prices are stored, shown and charged in whole rupiah, so the amount in the cart is the amount Midtrans receives. They are demonstration prices, not official JavaMifi rates.

An order becomes paid only through a verified server-side status: a webhook with a valid SHA-512 signature and matching amount, or a direct status request to Midtrans. The browser redirect is never trusted. Repeated and late notifications are harmless.

### Midtrans Sandbox

1. Create a Sandbox account at [dashboard.sandbox.midtrans.com](https://dashboard.sandbox.midtrans.com).
2. In **Settings → Access Keys → General Credentials**, generate a Server Key with *Snap Checkout: Write* and *Core API: Read*. Copy it to `MIDTRANS_SERVER_KEY`, and the Signature Secret Key to `MIDTRANS_SIGNATURE_KEY`. Keep `MIDTRANS_IS_PRODUCTION=false`.
3. On a public site, set the Payment Notification URL to `https://YOUR-DOMAIN/api/payments/webhook`.
4. Restart. Checkout now opens the hosted Snap page.

On localhost Midtrans cannot reach the webhook, so the result page asks Midtrans for the status instead.

### Payment simulator

Without a server key, checkout opens a page labelled as a simulator. It can approve, decline, expire or leave a payment pending. No money moves, and orders are marked "Simulator" in the CMS. The simulator switches off as soon as a server key is set. **A public site without a key lets anyone mark their own demo order as paid.**

## n8n automation

| Event | Workflow | Webhook path |
|---|---|---|
| Order created | [`n8n-order-created.json`](automation/n8n-order-created.json) | `/javamifi-order-created` |
| Payment succeeded | [`n8n-payment-success.json`](automation/n8n-payment-success.json) | `/javamifi-payment-success` |

Each workflow checks the secret, validates the payload, prepares a summary, optionally emails the customer, and replies with its execution ID. The store tries three times and marks an event as confirmed **only** when that reply arrives. Failures never block checkout and can be retried in **CMS → Automation**.

**Import and activate**

1. In n8n, choose **Import from File** for both JSON files.
2. Create a **Header Auth** credential named `x-javamifi-secret` with a long random value, and select it in the first node of both workflows.
3. Check that **Path** in the first node is still `javamifi-order-created` or `javamifi-payment-success`, because n8n can replace it on import. Then publish (activate) both workflows.
4. Set `N8N_WEBHOOK_URL` to the webhook base, for example `http://localhost:5678/webhook`, and `N8N_WEBHOOK_SECRET` to the same value. Restart the store.

Email is off by default, and the reply says so. To send email, add an SMTP credential, enable the email node and set `emailEnabled` to true.

## Interactive map

The map draws Natural Earth country shapes as SVG. `scripts/build-map.mjs` projects them ahead of time, and routes, markers and moving signals sit on separate layers. An earlier version used `react-simple-maps` and SVG animation, which repainted the whole map on every frame and made the page lag. Destinations and prices come from the database. Curved routes start in Jakarta and are illustrative, not network infrastructure, which the page states. Zoom with the buttons, pinch, or Ctrl and scroll. Markers work with the keyboard, and animation stops for visitors who prefer reduced motion or when the map is off screen.

## Travel assistant

The assistant reads destination, days, travelers, usage and budget, estimates the data needed, and ranks catalogue plans. It understands English and basic Indonesian.

- **Rule-based** (default): fixed parsing rules, labelled as such on the page.
- **AI-assisted**: set `ANTHROPIC_API_KEY`. The model reads the request and words the answer. Plans and prices still come from the database, and any failure falls back to the rules. It uses `claude-opus-5-6`, which requires 30-day data retention, with fallback models for refused requests.

Get a key in the [Claude Console](https://platform.claude.com). The app reads only `ANTHROPIC_API_KEY`.

## Themes

The first visit follows the system setting. The switch in the header saves a choice in the browser. A small script applies it before the first paint, so the page does not flash. Colours are tokens in `src/app/globals.css`.

## Supabase setup

1. Create a project. Under **Connect**, copy the **Transaction pooler** string to `DATABASE_URL`.
2. From **Settings → API Keys**, set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` and `SUPABASE_SECRET_KEY`.
3. Create the tables and the demo catalogue:

   ```bash
   npm run db:setup                 # add  -- --samples   for sample orders
   ```

4. Create the administrator from `ADMIN_EMAIL` and `ADMIN_PASSWORD`:

   ```bash
   npm run admin:create
   ```

`db:setup` records finished steps and can be run again. To reset the embedded database instead, stop the server and delete `.data/pgdata`.

### Administrator accounts

There is no public way to become an administrator. Sign-ups are always customers. Locally the account is created on first start, and `npm run admin:create` does it on Supabase.

## Environment variables

[`.env.example`](.env.example) describes every variable. All are optional locally. Never commit `.env.local`.

| Variable | Needed for |
|---|---|
| `APP_URL` | Production, for payment return links |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | The CMS |
| `DATABASE_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY` | Supabase and Vercel |
| `MIDTRANS_SERVER_KEY`, `MIDTRANS_SIGNATURE_KEY`, `MIDTRANS_IS_PRODUCTION` | Real sandbox payments |
| `N8N_WEBHOOK_URL`, `N8N_WEBHOOK_SECRET` | Automation |
| `REST_COUNTRIES_API_KEY`, `ANTHROPIC_API_KEY` | Optional upgrades |

## Testing

```bash
npm run lint
npm run typecheck
npm test                          # unit and database tests
npm run build && npm run test:e2e # browser tests, need Google Chrome
```

[TESTING.md](TESTING.md) lists what is covered and what is not.

## Deploy to Vercel

1. Set up Supabase as above. The embedded database does not work on Vercel.
2. Import the repository in Vercel. The defaults for Next.js are correct.
3. Add the environment variables. `APP_URL` is only needed for a custom domain.
4. Deploy, then set the Midtrans notification URL.

`vercel.json` runs the functions in Sydney (`syd1`), next to the database. Change it if your Supabase project is in another region.

## Known limitations

- Not yet run against live services: REST Countries v5 and the AI mode. [TESTING.md](TESTING.md) says what was checked instead.
- On the live demo, visitors cannot create customer accounts. Supabase asks for email confirmation, and its built-in email service only writes to members of the project team. Checkout and order tracking work without an account. An SMTP service, or switching off **Confirm email**, removes the limit.
- eSIM delivery is simulated. The QR code on the tracking page is a labelled demo and installs nothing.
- n8n runs after the response and retries for a few seconds. Later retries are manual.
- The embedded database serves one process, for development only.
- Refunds are recorded from Midtrans notifications, not started from the CMS.
- Changing a password and resetting it by email are not built.

## Demo disclosure

- The catalogue, prices, network names, stock, coupons and sample orders are invented and marked as demo data. They do not describe JavaMifi's services or partnerships.
- Customer quotes are samples and are labelled on the homepage.
- Dashboard figures separate Midtrans payments from simulated and sample ones.
- This is not an official JavaMifi website.

**Credits:** destination and traveler photos from [Unsplash](https://unsplash.com/license), flags from [flag-icons](https://github.com/lipis/flag-icons) (MIT), map shapes from [Natural Earth](https://www.naturalearthdata.com) through world-atlas. Other images come from the assessment's design references. A third-party logo was removed from the Pocket WiFi photo.
