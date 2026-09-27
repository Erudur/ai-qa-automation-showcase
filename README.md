# AI-Driven QA Automation Showcase

[![E2E Tests](https://github.com/Erudur/ai-qa-automation-showcase/actions/workflows/tests.yml/badge.svg)](https://github.com/Erudur/ai-qa-automation-showcase/actions/workflows/tests.yml)
![Playwright](https://img.shields.io/badge/Playwright-1.62-45ba4b?logo=playwright&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178c6?logo=typescript&logoColor=white)
![License](https://img.shields.io/badge/license-MIT-blue)

End-to-end test automation framework built with **Playwright + TypeScript**, developed
following an **AI-driven QA engineering process**: AI (Claude) was used from defining test
scope and architecture, through authoring and reviewing specs, to diagnosing a real CI
failure, plus a runtime feature that turns a raw test report into a plain-English summary.

👉 **[`docs/AI_DRIVEN_PROCESS.md`](docs/AI_DRIVEN_PROCESS.md)** is the most interesting file
here — it documents a genuine red build and how it was diagnosed and proven, not just the
happy path.

This is a portfolio project. It runs against [demoblaze.com](https://www.demoblaze.com/), a
public e-commerce demo built for practising automation, so anyone can clone this repo and
run the same suite against the same live target.

## Why this project

I built this to demonstrate what a QA Automation Engineer role needs day to day: a
maintainable framework rather than a pile of scripts, test design decisions with documented
trade-offs, CI/CD wired end to end, and — since AI tooling is now part of how QA engineers
actually work — a transparent example of using AI well, including being explicit about
[what in here is and isn't really AI](docs/AI_DRIVEN_PROCESS.md#5-honesty-note-on-self-healing-locators).

## The core design decision: two targets, one suite

The same specs run against two targets:

- **A local mock of the app** (`tools/mock-demoblaze`) — hermetic and deterministic. This is
  the **blocking** CI signal, so a red build always means *our code broke*.
- **The live demoblaze.com** — real-world signal across Chromium, Firefox and WebKit, but a
  third-party site nobody here controls, so it is reported as **informational**.

Without that split, a red build is ambiguous: did the framework break, or did somebody
else's demo site change or go down? Presenting a third-party outage as a defect in your own
repo teaches a team to ignore its own CI. Details in
[`docs/TEST_STRATEGY.md`](docs/TEST_STRATEGY.md).

## Features

- **Page Object Model** (`src/pages`) with a typed fixtures layer (`src/fixtures`), so specs
  read as user journeys rather than raw Playwright calls.
- **Layered coverage**: UI journeys (auth, catalog, cart, checkout) plus browser-less API
  checks that verify payload shape and id uniqueness, not just a 200.
- **Isolated test data**: every test registers its own throwaway user, and cart specs log in
  first — because demoblaze's anonymous cart is a single global bucket shared by every
  visitor on the internet.
- **Waits that assert on state, not transport**: category filtering waits for the grid to
  actually change, so assertions can't pass against stale content.
- **AI-assisted run summary**: `ai/summarize-results.ts` computes a deterministic verdict
  (including an explicit `nothing-ran`, so a fully-skipped run can never be reported as
  green) and optionally has Claude narrate it for non-QA stakeholders.
- **Resilient locators**: a fallback-chain strategy (`src/utils/resilientLocator.ts`) that
  recovers from a drifted primary selector and reports the drift instead of failing silently.
- **Tests verified to be able to fail**: assertions were checked by injecting faults into the
  mock — 13 of 18 specs went red, and the 5 survivors were exactly the ones not touching the
  mutated behaviour.
- **Live-site findings fed back into the mock**: when the nightly run surfaced a Bootstrap
  modal race, the mock was extended to reproduce it *before* the fix was written, so the
  hermetic suite now guards against that regression permanently.

## Project structure

```
.
├── ai/                        # AI-assisted report summarizer (+ generated summary, gitignored)
├── docs/
│   ├── AI_DRIVEN_PROCESS.md   # How AI was used; the CI failure, diagnosed
│   └── TEST_STRATEGY.md       # Scope, data strategy, reliability decisions
├── src/
│   ├── fixtures/              # Custom Playwright fixtures (page objects, user setup)
│   ├── pages/                 # Page Object Model classes
│   └── utils/                 # Test data generation, resilient locator helper
├── tests/
│   ├── api/                   # Backend checks (no browser)
│   ├── auth/                  # Signup / login / logout
│   ├── cart/                  # Add / remove / totals
│   ├── catalog/               # Browsing & product details
│   └── checkout/              # End-to-end purchase flow
├── tools/mock-demoblaze/      # Local mock of the app under test (hermetic CI target)
├── .github/workflows/tests.yml
├── playwright.config.ts       # Live site
└── playwright.mock.config.ts  # Local mock
```

## Getting started

```bash
git clone https://github.com/Erudur/ai-qa-automation-showcase.git
cd ai-qa-automation-showcase
npm install
npx playwright install --with-deps
cp .env.example .env   # optional — only to enable the AI narrative summary
```

## Running the suite

```bash
npm run test:mock        # against the local mock: fast, deterministic, no network
npm test                 # against the live demoblaze.com, all browsers
npm run test:headed      # watch it run in a real browser window
npm run test:ui          # Playwright's interactive UI mode
npm run test:auth        # one area only (same for catalog/cart/checkout/api)
npm run report           # open the last HTML report
```

`npm run test:mock` starts and stops the mock server automatically via Playwright's
`webServer`, so there's nothing to run in a second terminal.

After a run, generate the (optionally AI-narrated) summary:

```bash
npm run ai:summarize
```

Without `ANTHROPIC_API_KEY` set this still produces a full deterministic summary at
`ai/last-run-summary.md` — the AI narrative is additive, never required.

## CI/CD

Every push and pull request to `main` runs `.github/workflows/tests.yml`:

1. **`self-check`** — the full suite against the local mock. Blocking; this is what the
   badge above reflects.
2. **`live-site`** — the same specs against demoblaze.com on Chromium, Firefox and WebKit.
   Informational, with its AI summary written to the job page.
3. **`publish-report`** — publishes the HTML report to **GitHub Pages** on pushes to `main`.

A nightly scheduled run keeps checking the live site even when nobody is committing.

## Tech stack

Playwright · TypeScript · GitHub Actions · GitHub Pages · Anthropic API (optional)

## Contact

Built by Abel Diaz — [Underc0de](https://underc0de.org) · abel@underc0de.org
