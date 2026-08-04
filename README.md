# AI-Driven QA Automation Showcase

[![E2E Tests](https://github.com/<TU_USUARIO>/ai-qa-automation-showcase/actions/workflows/tests.yml/badge.svg)](https://github.com/<TU_USUARIO>/ai-qa-automation-showcase/actions/workflows/tests.yml)
![Playwright](https://img.shields.io/badge/Playwright-1.62-45ba4b?logo=playwright&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178c6?logo=typescript&logoColor=white)
![License](https://img.shields.io/badge/license-MIT-blue)

End-to-end test automation framework built with **Playwright + TypeScript**, developed
following an **AI-driven QA engineering process**: AI (Claude) was used throughout — from
defining test scope and architecture, to writing and reviewing specs, to a runtime feature
that turns a raw test report into a plain-English summary. See
[`docs/AI_DRIVEN_PROCESS.md`](docs/AI_DRIVEN_PROCESS.md) for exactly how and where.

This is a portfolio project. It runs against [demoblaze.com](https://www.demoblaze.com/),
a public e-commerce demo built for practicing automation, so anyone can clone this repo
and run the exact same suite against the exact same live target.

## Why this project

I built this to demonstrate what a QA Automation Engineer role actually needs day to day:
a maintainable framework (not a pile of scripts), sound test design decisions with
documented trade-offs, CI/CD wired end to end, and — since AI tooling is now part of how
QA engineers actually work — a transparent example of using AI well: as an accelerant for
scaffolding and review, and as one concrete, honestly-scoped feature inside the framework
itself (see [Honesty note on "self-healing" locators](docs/AI_DRIVEN_PROCESS.md#3-honesty-note-on-self-healing-locators)).

## Features

- **Page Object Model** (`src/pages`) with a typed fixtures layer (`src/fixtures`) so specs
  read as user journeys, not raw Playwright calls.
- **Cross-browser**: Chromium, Firefox, and WebKit run in CI by default.
- **Layered coverage**: UI journeys (auth, catalog, cart, checkout) plus fast, browser-less
  API smoke checks.
- **CI/CD**: GitHub Actions runs the full suite on every push/PR and nightly, retries
  flaky failures, and publishes the HTML report to GitHub Pages.
- **AI-assisted run summary**: `ai/summarize-results.ts` turns the Playwright JSON report
  into a deterministic pass/fail digest, plus an optional AI-generated plain-English
  narrative when an Anthropic API key is configured.
- **Resilient locators**: a fallback-chain locator strategy (`src/utils/resilientLocator.ts`)
  that recovers from a drifted primary selector and reports the drift instead of just
  failing outright.
- **Safe-by-design test data**: every test creates its own throwaway user/data, since the
  target is a real, shared, public demo instance (see [`docs/TEST_STRATEGY.md`](docs/TEST_STRATEGY.md)).

## Project structure

```
.
├── ai/                        # AI-assisted report summarizer + generated summary (gitignored)
├── docs/
│   ├── AI_DRIVEN_PROCESS.md   # How AI was used to build & run this project
│   └── TEST_STRATEGY.md       # Scope, data strategy, reliability decisions
├── src/
│   ├── fixtures/              # Custom Playwright test fixtures (page object wiring)
│   ├── pages/                 # Page Object Model classes
│   └── utils/                 # Test data generation, resilient locator helper
├── tests/
│   ├── api/                   # Backend smoke checks (no browser)
│   ├── auth/                  # Signup / login / logout
│   ├── cart/                  # Add / remove / totals
│   ├── catalog/               # Browsing & product details
│   └── checkout/              # End-to-end purchase flow
├── .github/workflows/tests.yml
└── playwright.config.ts
```

## Getting started

```bash
git clone https://github.com/<TU_USUARIO>/ai-qa-automation-showcase.git
cd ai-qa-automation-showcase
npm install
npx playwright install --with-deps
cp .env.example .env   # optional — only needed to enable the AI narrative summary
```

## Running the suite

```bash
npm test                 # full suite, all browsers, headless
npm run test:headed      # watch it run in a real browser window
npm run test:ui          # Playwright's interactive UI mode
npm run test:auth        # just the auth suite (same pattern for catalog/cart/checkout/api)
npm run report           # open the last HTML report
```

After a run, generate the (optionally AI-narrated) summary:

```bash
npm run ai:summarize
```

Without `ANTHROPIC_API_KEY` set, this still produces a full deterministic summary at
`ai/last-run-summary.md` — the AI narrative is additive, never required.

## CI/CD

Every push and pull request to `main` triggers `.github/workflows/tests.yml`, which:

1. Installs dependencies and Playwright's browsers.
2. Runs the full suite across Chromium, Firefox, and WebKit.
3. Generates the AI-assisted run summary.
4. Uploads the HTML report and AI summary as build artifacts.
5. Publishes the HTML report to **GitHub Pages** on pushes to `main`.

A nightly scheduled run also keeps the suite honest against the live demo site even when
no one is actively committing.

## Documentation

- [`docs/TEST_STRATEGY.md`](docs/TEST_STRATEGY.md) — scope, data strategy, and reliability
  design decisions, with an explicit "what I'd add next" section.
- [`docs/AI_DRIVEN_PROCESS.md`](docs/AI_DRIVEN_PROCESS.md) — how AI was used at every stage
  of building this repo, and exactly where it runs at test-report time.

## Tech stack

Playwright · TypeScript · GitHub Actions · GitHub Pages · Anthropic API (optional)

## Contact

Built by Abel — [Underc0de](https://underc0de.org) · abel@underc0de.org
