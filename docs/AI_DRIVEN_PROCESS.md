# AI-Driven QA Automation: how this project was built

This repository is a showcase of an **AI-driven QA automation workflow** — not just a set
of Playwright tests, but a demonstration of how AI pair-programming was used across the
whole lifecycle of building a test automation framework: planning, scaffolding, writing
tests, reviewing them, and adding AI-assisted tooling on top of the suite itself.

## 1. Where AI was used in building this repo

| Stage | How AI (Claude) was used |
|---|---|
| Requirements → test scope | Translated a plain-English goal ("show a QA automation process") into a concrete test scope: which user journeys to cover, what to explicitly leave out of scope, and why (see `docs/TEST_STRATEGY.md`). |
| Architecture | Proposed and implemented the Page Object Model layout (`src/pages`), a fixtures layer to compose page objects (`src/fixtures/pages.fixture.ts`), and a config (`playwright.config.ts`) with separate browser/API projects. |
| Test authoring | Generated the initial draft of every spec file from the user journeys defined in the strategy doc, then iterated on selectors and assertions once the target site's real DOM/dialog behavior was accounted for. |
| Resilience patterns | Implemented `src/utils/resilientLocator.ts`, a fallback-chain locator resolver modeled on the same *pattern* used by commercial self-healing test tools (Healenium, Testim): try a prioritized list of selector strategies, log which one actually resolved, and surface drift before it becomes a hard failure. This is a rule-based heuristic, not a live ML model — see the caveat below. |
| CI/CD | Authored the GitHub Actions workflow (`.github/workflows/tests.yml`), including scheduled nightly runs, multi-browser matrix, and publishing the HTML report to GitHub Pages. |
| Documentation | Wrote this document and `docs/TEST_STRATEGY.md` to make the reasoning behind test scope and design decisions explicit and reviewable — not just the "what" but the "why". |

## 2. Where AI runs *inside* the automation itself

Beyond using AI to build the framework, the framework includes one genuine runtime AI
integration:

**`ai/summarize-results.ts`** — after a test run, this script reads the Playwright JSON
report and:
- always produces a deterministic pass/fail/flaky/duration summary (no AI, no network
  calls — this is what keeps the pipeline dependency-free by default), and
- **if `ANTHROPIC_API_KEY` is configured** (as a GitHub Actions secret or local `.env`),
  sends the aggregated stats and failure messages to a Claude model and asks for a short,
  plain-English executive summary aimed at a non-QA stakeholder — the kind of "what broke
  and what should we do about it" narrative a team lead would want in a Slack message,
  generated automatically from the raw test report.

This design deliberately keeps the AI call **out of the test execution path** — it runs
as a post-processing/reporting step, so test timing and determinism are never affected by
an external API's latency or availability.

## 3. Honesty note on "self-healing" locators

`resilientLocator.ts` is described in its own module docstring as a **heuristic pattern**,
not a machine-learning model. It's included here because it's a real, useful technique
associated with "AI-driven testing" tooling, and because being explicit about what *is*
and *isn't* actually AI is part of demonstrating good engineering judgment — overselling a
fallback chain as "AI" would undermine the one part of this repo that genuinely does call
a model (`ai/summarize-results.ts`).

## 4. Why this matters for a QA Automation role

The goal of this repository is to demonstrate two things at once: the ability to design
and maintain a professional, maintainable automation framework (architecture, resilience,
CI/CD, documentation) *and* the ability to use AI tools effectively and honestly as part
of that engineering process — treating AI as a collaborator that accelerates scaffolding
and review, not as a black box that replaces understanding the system under test.
