# Test Strategy

## System under test

[demoblaze.com](https://www.demoblaze.com/) — a public e-commerce demo built specifically
for practising test automation. It is used here over a private product for two reasons: it
is publicly verifiable (anyone reviewing this repository can run the suite against the same
live target), and it exercises the categories of flow a QA Automation Engineer role actually
owns — authentication, catalog browsing, cart management, and checkout.

## Two targets, one suite

The same specs run against two targets, and the distinction is the most important design
decision in this repository:

| Target | Config | Role in CI |
|---|---|---|
| Local mock (`tools/mock-demoblaze`) | `playwright.mock.config.ts` | **Blocking.** Hermetic and deterministic, so a red run always means "our code broke". |
| Live demoblaze.com | `playwright.config.ts` | **Informational.** Real-world signal, but a third-party site nobody here controls. |

Without this split, a red build is ambiguous: did the framework break, or did a demo site
somebody else operates change or go down? Making a third-party outage look like a defect in
your own repository trains a team to ignore its own CI, which is worse than having no CI.
So the authoritative signal is hermetic, and the live run is reported honestly as
informational rather than being quietly retried until it looks green.

The mock reproduces demoblaze's element ids, its native `alert()` messages, and its
XHR-driven async rendering. It validates framework *mechanics* — dialog handling,
page-object wiring, waits, cart isolation, assertion strength. It explicitly does **not**
prove the live site's selectors are unchanged; only the live run can do that.

## Scope

| Layer | What's covered | Why |
|---|---|---|
| UI — Auth | Signup (success, duplicate user, empty fields), Login (success, wrong password, unknown user), Logout | Highest-risk area of any app, and the one most likely to break silently after a frontend refactor. |
| UI — Catalog | Default listing, category filters, product detail page | Confirms navigation and data-binding between listing and detail views. |
| UI — Cart | Add item, remove item, exact running total | Core commerce flow, and stateful — a good stand-in for typical feature testing. |
| UI — Checkout | Happy-path purchase, validation on an incomplete order form | Full user journey rather than isolated units. |
| API | Catalog payload shape and id uniqueness | Fast, browser-less signal; also catches data defects a "status 200" check would miss. |

Out of scope by design: payment gateway integration (demoblaze accepts any card number —
there is no processor to test), load/performance testing, and destructive API writes against
the shared public backend.

## Data strategy

demoblaze.com is a **shared public environment** — the same instance thousands of other
learners and pipelines hit. Two rules follow:

1. **Every test creates its own data.** Usernames are generated per run
   (`src/utils/testData.ts`), so no test collides with another account, and nothing assumes
   a pre-existing account exists.
2. **Cart tests log in first.** This is not incidental. On demoblaze the cart is keyed by
   the logged-in user's token, and the *anonymous* cart is effectively one global bucket
   shared by every visitor on the internet. Shopping as a guest would mean asserting on
   item counts and totals that strangers can mutate mid-test. The `loggedInUser` fixture
   gives each test its own cart.

## Reliability choices

- **Native dialogs are handled explicitly.** demoblaze uses `alert()` for most feedback.
  `BasePage.withDialog` centralises capturing and asserting those messages — including the
  ordering constraint documented in that file, which is easy to get wrong and deadlocks the
  whole suite when you do.
- **Waits assert on state, not on transport.** Category filtering waits for the product
  grid to actually change, not merely for the XHR to return — the previous category's cards
  stay in the DOM until the response callback repaints them, so a transport-level wait lets
  assertions run against stale content and pass for the wrong reason.
- **Assertions are specific.** The cart total test asserts the exact arithmetic rather than
  `> 0`; the category tests assert that other categories are *absent*, not merely that one
  expected item is present. A test whose name promises more than its assertion checks is
  worse than no test, because it manufactures confidence.
- **Retries in CI only, and never against the mock.** The live run retries twice to absorb
  third-party network flakiness. The mock run has retries disabled — it is deterministic, so
  a retry there could only hide a real bug.
- **Traces, video and screenshots on failure only.** Full reproduction evidence when
  something breaks, small artifacts when it doesn't.

## Verifying the tests themselves

A suite that cannot fail is worthless, so the assertions were checked by deliberately
breaking the mock — changing an alert's wording, inflating the cart total, and making the
category endpoint ignore its filter. 13 of 18 specs turned red, and the 5 that stayed green
were exactly the ones not exercising the mutated behaviour. That is the cheapest available
form of mutation testing and it belongs in any framework's own definition of done.

## What I would add next

- Visual regression checks for the catalog and product pages.
- Contract tests against the API once its schema is pinned to a stable environment,
  replacing today's shape assertions.
- Cross-browser coverage in the blocking job. It currently runs on Chromium only, with
  Firefox and WebKit covered in the informational live run.
- Accessibility assertions (`@axe-core/playwright`) on the main journeys.
