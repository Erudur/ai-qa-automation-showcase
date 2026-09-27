# AI-Driven QA Automation: how this project was built

This repository is a showcase of an **AI-driven QA automation workflow** — not just a set of
Playwright tests, but a demonstration of how AI pair-programming was used across the whole
lifecycle of building a test framework: planning, scaffolding, authoring, *debugging a real
CI failure*, and adding AI-assisted tooling on top of the suite itself.

## 1. Where AI was used in building this repo

| Stage | How AI (Claude) was used |
|---|---|
| Requirements → test scope | Translated a plain-English goal into a concrete scope: which journeys to cover, what to leave out, and why (`docs/TEST_STRATEGY.md`). |
| Architecture | Proposed and implemented the Page Object Model layout (`src/pages`), the fixtures layer (`src/fixtures`), and the two-target config split (mock vs live). |
| Test authoring | Generated the first draft of every spec from the journeys defined in the strategy doc, then iterated. |
| Debugging | Diagnosed the first red CI run from evidence rather than by guesswork — see section 3, which is the most instructive part of this repository. |
| Resilience patterns | Implemented `src/utils/resilientLocator.ts`, a prioritised fallback-chain locator resolver modelled on the pattern used by commercial self-healing tools. Rule-based, not ML — see the caveat in section 5. |
| Verification harness | Built `tools/mock-demoblaze`, a local mock reproducing the target's ids, `alert()` messages and async rendering, so the framework can be validated hermetically. |
| CI/CD | Authored `.github/workflows/tests.yml`, including the blocking/informational job split and GitHub Pages publishing. |
| Documentation | Wrote these docs to make the reasoning reviewable — the "why", not just the "what". |

## 2. Where AI runs *inside* the automation itself

**`ai/summarize-results.ts`** — after a run, this reads the Playwright JSON report and:

- always produces a deterministic verdict and pass/fail/flaky/skipped digest, with no
  network calls, so the pipeline has zero external dependencies by default; and
- **if `ANTHROPIC_API_KEY` is configured**, sends the aggregated stats and failure messages
  to a Claude model for a short plain-English executive summary aimed at a non-QA
  stakeholder — the "what broke and what should we do" note a lead wants in Slack,
  generated straight from the raw report.

Two deliberate design decisions:

- The AI call sits **outside the test execution path**. It is a post-processing step, so
  test timing and determinism never depend on an external API's latency or availability.
- The **deterministic verdict is computed first and passed to the model as a constraint**.
  The model narrates a classification it cannot overrule. An earlier version let the model
  reason from raw counts alone, and a run where every test was *skipped* was summarised as
  healthy — zero failures, therefore green. A QA report that turns "nothing ran" into "all
  good" is worse than no report, so `nothing-ran` is now its own explicit verdict.

## 3. The most useful thing in this repo: a real CI failure, diagnosed

The first push went red, and the fix is more informative than the passing suite.

**Symptom.** Almost every UI spec timed out. The visible CI error was only the workflow's
own `exit 1`, which said nothing about the cause.

**Root cause.** The helper that captures demoblaze's native `alert()` messages was written
in the intuitive order:

```ts
await click();                              // ← never resolves
const dialog = await waitForEvent('dialog');
await dialog.accept();
```

In Playwright, while a dialog is open and unhandled the action that opened it does not
complete. So the click waits for the dialog to be handled, and the handler waits for the
click: a deadlock. Because signup runs in a fixture, that single helper took down auth,
cart, catalog and checkout together.

**How it was confirmed — not assumed.** Rather than patching on a hunch, both the old and
new implementations were run head-to-head against a minimal local page containing one
button that calls `alert()`:

```
ACTUAL:    FALLO en 30004ms -> locator.click: Timeout 30000ms exceeded
CORREGIDO: OK en 63ms -> "Sign up successful."
```

That reproduction took under a minute and turned a guess into a fact. The fix (accept the
dialog *inside* the listener, so the pending action unblocks, and surface the message via a
separate promise) is in `src/pages/BasePage.ts`, documented with the constraint so nobody
reintroduces it.

**What the same investigation then surfaced.** Building the mock to verify the fix exposed
three more defects that the live run had been masking:

1. A category-filter wait that only waited for the XHR, so assertions ran against the
   previous category's cards and could pass on stale data.
2. Cart specs shopping as an anonymous guest — where demoblaze's cart is a single global
   bucket shared by every visitor — making counts and totals mutable by strangers.
3. A `toHaveURL(/demoblaze\.com/)` assertion that added no value and hard-coupled the spec
   to one environment.

**The lesson worth carrying into a team:** the framework itself needs a test environment.
A suite whose only target is a third-party site cannot distinguish "my code is broken" from
"their site changed", and that ambiguity is where trust in CI goes to die.

## 3b. The mock earning its keep: a live-site race, fed back into the hermetic suite

Two months of nightly runs later, the live-site job had settled at 52 passed, 1 failed,
3 flaky. The single hard failure, on `signing up twice with the same username is rejected`:

```
TimeoutError: locator.waitFor: Timeout 10000ms exceeded.
  waiting for locator('#signInModal') to be visible
  23 × locator resolved to hidden <div ... id="signInModal" class="modal fade" aria-hidden="true">
```

**Root cause.** Bootstrap silently ignores a request to show a modal while a previous one
is still running its fade-out transition. demoblaze closes the signup modal right after a
successful signup, and does it behind a native `alert()` that blocks the JS thread. The
step timeline shows the test accepting that alert and clicking the trigger again ~14 ms
later — squarely inside the transition window. The click was swallowed and the modal never
reappeared.

**What made this interesting.** The mock did not catch it, because it opened and closed
modals instantly with `display`, with no transition to race against. So the mock was
extended to model Bootstrap's actual behaviour — a `hide()` starts a 400 ms window during
which `show()` is a no-op — and the suite was re-run *before* touching the page objects.
The bug reproduced immediately, and more broadly than on the live site: 9 of 18 specs
failed, not 1. The live site had simply been lucky about timing on most of them.

**The fix** (`BasePage.openModal`) retries the whole click-then-wait block via
`expect(...).toPass()`, which rides out the transition without coupling the page objects to
Bootstrap's internal state or sprinkling fixed sleeps through the suite. Afterwards: 18/18
green against the stricter mock. The same helper now backs the login and order modals, and
the cart-deletion assertion — one of the three flaky results — got a timeout matched to a
real backend round-trip.

**The trade-off, stated plainly:** retrying a trigger click could in principle mask an
application bug where a modal only opens on the second attempt. That is the accepted cost
of handling a UI framework's transition model, and it is written in the helper's docstring
so the next person weighs it deliberately rather than discovering it by surprise.

**The lesson:** a flaky third-party result is not noise to be retried away. This one was a
real defect in the page objects, and the right response was to make the hermetic
environment reproduce it, so it can never regress silently again.

## 4. Verifying that the tests can actually fail

Green tests prove nothing until you have seen them go red for the right reason. Faults were
injected into the mock — an alert's wording changed, the cart total inflated by 1, the
category endpoint made to ignore its filter — and 13 of 18 specs failed, with the 5
survivors being precisely those that do not touch the mutated behaviour. Cheap mutation
testing, run before shipping.

## 5. Honesty note on "self-healing" locators

`resilientLocator.ts` is a **heuristic fallback chain**, not a machine-learning model. It is
included because it is a real, useful technique associated with AI-driven testing tooling,
and it reports which strategy actually resolved so selector drift is visible before it
breaks the suite. Labelling it plainly matters: overselling a fallback chain as "AI" would
undermine the part of this repo that genuinely does call a model.

## 6. Why this matters for a QA Automation role

The aim is to demonstrate two things at once: the ability to design and maintain a
professional automation framework — architecture, resilience, hermetic verification, CI/CD,
documentation — and the ability to use AI tooling effectively *and honestly* as part of that
process. AI here is a collaborator that accelerates scaffolding and sharpens diagnosis, not
a black box that replaces understanding the system under test or the test framework itself.
