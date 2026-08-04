import { Locator, Page, TestInfo } from '@playwright/test';

/**
 * Heuristic "self-healing" locator resolution.
 *
 * Real self-healing frameworks (e.g. Healenium, Testim) use recorded interaction
 * history and ML-ranked candidate selectors to recover from broken locators without
 * failing the run. This module implements the same *pattern* at a scale that fits a
 * single project: a prioritized chain of candidate strategies is tried in order, the
 * first one that resolves to a visible element wins, and whichever strategy succeeded
 * is attached to the test report — so a maintainer can see the primary selector is
 * drifting before it actually breaks the suite.
 *
 * It intentionally does not call an external model at runtime (that would make tests
 * slower and non-deterministic). The AI-assisted part of this project is applied
 * offline/at report time instead — see ai/summarize-results.ts.
 */

export type LocatorStrategy = {
  name: string;
  resolve: () => Locator;
};

export async function resolveResilient(
  page: Page,
  strategies: LocatorStrategy[],
  testInfo?: TestInfo,
  perStrategyTimeoutMs = 2_000,
): Promise<Locator> {
  const attempts: string[] = [];

  for (const strategy of strategies) {
    const locator = strategy.resolve();
    try {
      await locator.first().waitFor({ state: 'visible', timeout: perStrategyTimeoutMs });
      if (strategy !== strategies[0]) {
        const message = `[resilient-locator] primary selector drifted — recovered via "${strategy.name}" (tried: ${attempts.join(', ')})`;
        // eslint-disable-next-line no-console
        console.warn(message);
        await testInfo?.attach('self-healing-locator', {
          body: message,
          contentType: 'text/plain',
        });
      }
      return locator;
    } catch {
      attempts.push(strategy.name);
    }
  }

  throw new Error(
    `[resilient-locator] all ${strategies.length} candidate strategies failed: ${attempts.join(', ')}`,
  );
}
