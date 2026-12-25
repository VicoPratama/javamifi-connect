# Architecture

```mermaid
flowchart LR
  subgraph Browser
    Store[Storefront and map]
    CMS[CMS]
  end
  subgraph Next[Next.js on Vercel]
    Pages[Server components]
    API[Route handlers<br/>Zod, auth, rate limits]
    Services[Service layer]
  end
  DB[(PostgreSQL<br/>Supabase or embedded)]
  Auth[Supabase Auth or local session]
  Mid[Midtrans Snap]
  N8N[n8n workflows]
  Countries[Country APIs]
  Claude[Claude API, optional]

  Store --> Pages
  Store --> API
  CMS --> Pages
  CMS --> API
  Pages --> Services
  API --> Services
  API --> Auth
  Services -->|RLS roles| DB
  Services -->|create, check status| Mid
  Mid -->|signed webhook| API
  Services -->|secret header| N8N
  N8N -->|ok and execution ID| Services
  Services --> Countries
  Services --> Claude
```

## An order, step by step

```mermaid
sequenceDiagram
  actor T as Traveler
  participant A as API
  participant D as PostgreSQL
  participant M as Midtrans
  participant N as n8n
  T->>A: POST /orders (variant IDs, quantities, total seen)
  A->>D: Read prices, compare total
  A->>D: create_order(): order, items, payment, stock in one transaction
  A-->>T: Reference and private token
  A->>N: order.created (after the response)
  T->>A: POST /payments/create
  A->>M: Create Snap transaction
  T->>M: Pays on the Snap page
  M->>A: Webhook
  A->>A: Check signature and amount
  A->>D: apply_payment_status(), once
  A->>N: payment.succeeded
  N-->>A: ok, executionId
  A->>D: Save the result
```

## Decisions

**One SQL layer, two databases.** `src/lib/db` runs the same SQL on Supabase through postgres.js and on PGlite, which is PostgreSQL compiled to WebAssembly. The project runs with no setup, and the schema, functions and policies that run locally are the ones that run in production.

**RLS on the server too.** Each query runs as `anon`, `authenticated` or, for order, payment and automation writes only, the service role. A mistake in a page cannot expose drafts or another customer's order.

**The browser never sets a price.** It sends variant IDs, quantities and the total it displayed. The server prices the cart again and refuses the order if the totals differ. An idempotency key makes a double click create one order.

**Payment status has one writer.** `apply_payment_status` locks the payment row and allows only valid transitions. The simulator uses the same function. Administrators have no database permission to change it.

**Automation is evidence-based.** Every event is stored before it is sent. Success needs `ok: true` and an execution ID from the workflow, because n8n can answer 200 before a workflow has done anything.

**Failures stay contained.**

| Outage | Effect |
|---|---|
| Country API | Next source, then catalogue data |
| Exchange rate | Last rate, then the configured rate, saved with the payment |
| Midtrans | Order is kept and payment can be retried |
| n8n | Order continues, event is marked failed with a retry button |
| Claude API | Rule-based assistant |

## Security

- Input is validated with Zod in every handler. SQL uses parameters only.
- Sessions are HTTP-only cookies. The role is read from the database on each request.
- State-changing browser requests must come from the same origin.
- Login, sign-up, orders, payments, tracking and the assistant are rate-limited. Client addresses are stored as hashes.
- Uploads are checked by file content, limited to 4 MB, and SVG is refused.
- Guests read an order with its reference and email, or with a random token.
- Secret keys are read only in server modules, which fail the build if a client component imports them.
