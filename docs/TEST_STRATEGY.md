# Test Strategy

## System under test

[demoblaze.com](https://www.demoblaze.com/) — a public e-commerce demo application built
specifically for practicing test automation. It is intentionally used here over a private
product for two reasons: it is publicly verifiable (anyone reviewing this repository can
run the suite against the same live target), and it exercises the same categories of flows
a real QA Automation Engineer role would own — authentication, catalog browsing, cart
management, and checkout.

## Scope

| Layer          | What's covered                                             | Why                                                                 |
|----------------|--------------------------------------------------------------|----------------------------------------------------------------------|
| UI — Auth      | Signup (success, duplicate user, empty fields), Login (success, wrong password, unknown user), Logout | Highest-risk area of any app; also the area most likely to break silently after a frontend refactor. |
| UI — Catalog   | Default listing, category filters (Phones/Laptops/Monitors), product detail page | Confirms navigation and data-binding between listing and detail views. |
| UI — Cart      | Add item, remove item, running total                        | Core commerce flow; state depends on prior UI actions (add-to-cart), a good stand-in for typical stateful feature testing. |
| UI — Checkout  | Happy-path purchase, validation on incomplete order form     | End-to-end business flow; validates the full user journey, not just isolated units. |
| API            | Read-only smoke checks against the JSON backend              | Fast, browser-less signal that catches backend outages before spending CI minutes on UI specs. |

Out of scope (by design, not oversight): payment gateway integration (demoblaze accepts
any card number — there is no real payment processor to test), load/performance testing,
and destructive API writes against the shared public backend (signup/login/order are
exercised through the real UI instead, where cause and effect are directly observable).

## Data strategy

demoblaze.com is a **shared public environment** — the same instance thousands of other
learners and CI pipelines hit. Two rules follow from that:

1. **Every test creates its own data.** Usernames are generated per-run
   (`src/utils/testData.ts`) so tests never collide with another user's account, and
   nothing here assumes a specific pre-existing account exists.
2. **No assumption about full catalog state.** Category filter tests assert that
   *at least one* known product from a stable subset appears, rather than asserting an
   exact, brittle count — the demo catalog has changed size before and will again.

## Reliability choices

- **Native dialogs are handled explicitly.** demoblaze relies on `alert()` for most
  feedback (signup/login errors, "product added"). `BasePage.withDialog` centralises
  capturing and asserting on those, instead of letting Playwright silently auto-dismiss
  them.
- **Multi-browser by default.** Chromium, Firefox, and WebKit projects all run in CI —
  a demo/portfolio project is exactly the place to prove cross-browser coverage without
  needing a paid device farm.
- **Traces/videos only on failure.** Keeps CI artifacts small while still giving full
  reproduction evidence (trace viewer + video + screenshot) when something breaks.
- **Retries in CI only, never locally.** `playwright.config.ts` retries failed tests
  twice in CI to absorb the flakiness inherent to any test hitting a real, shared,
  third-party site over the network — while keeping local runs strict (fail fast) for
  faster feedback while authoring tests.

## What I would add next

- Visual regression checks (Playwright's built-in screenshot assertions) for the
  catalog and product pages.
- Contract tests for the `api.demoblaze.com` endpoints once/if their schema is
  documented, replacing today's transport-level-only smoke checks.
- A small seeded/staging environment (e.g. a self-hosted fork of the demo app) to safely
  add write-path API tests without touching shared public data.
