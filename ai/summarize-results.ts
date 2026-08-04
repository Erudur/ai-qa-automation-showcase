/**
 * AI-driven run summarizer.
 *
 * Reads the Playwright JSON reporter output (test-results/results.json) and
 * produces a short, human-readable report at ai/last-run-summary.md.
 *
 * Two modes:
 *  - Deterministic mode (always available): aggregates pass/fail/flaky counts
 *    and lists failing tests with their error message. No network calls, no
 *    dependencies — this is what keeps CI green even without any secrets
 *    configured.
 *  - AI narrative mode (when ANTHROPIC_API_KEY is set): sends the same
 *    aggregated data to Claude and asks for a short plain-English executive
 *    summary aimed at a non-QA stakeholder (what broke, likely blast radius,
 *    suggested next step) — appended below the deterministic section.
 *
 * This is intentionally run *after* the test run (as a report-generation
 * step), not from inside a test, so it never affects test timing or
 * determinism.
 */
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

interface PlaywrightJsonResult {
  stats: {
    expected: number;
    unexpected: number;
    flaky: number;
    skipped: number;
    duration: number;
  };
  suites: PlaywrightSuite[];
}

interface PlaywrightSuite {
  title: string;
  suites?: PlaywrightSuite[];
  specs: PlaywrightSpec[];
}

interface PlaywrightSpec {
  title: string;
  ok: boolean;
  tests: Array<{
    status: string;
    results: Array<{ status: string; error?: { message?: string } }>;
  }>;
}

interface FailingTest {
  title: string;
  error: string;
}

function collectFailures(suites: PlaywrightSuite[], acc: FailingTest[] = []): FailingTest[] {
  for (const suite of suites) {
    for (const spec of suite.specs ?? []) {
      if (!spec.ok) {
        const lastResult = spec.tests.flatMap((t) => t.results).at(-1);
        acc.push({
          title: spec.title,
          error: lastResult?.error?.message?.split('\n')[0] ?? 'Unknown error',
        });
      }
    }
    if (suite.suites?.length) {
      collectFailures(suite.suites, acc);
    }
  }
  return acc;
}

function buildDeterministicSummary(report: PlaywrightJsonResult, failures: FailingTest[]): string {
  const { expected, unexpected, flaky, skipped, duration } = report.stats;
  const total = expected + unexpected + flaky + skipped;
  const durationSeconds = (duration / 1000).toFixed(1);

  const lines = [
    '# Test Run Summary',
    '',
    `- Total: ${total}`,
    `- Passed: ${expected}`,
    `- Failed: ${unexpected}`,
    `- Flaky: ${flaky}`,
    `- Skipped: ${skipped}`,
    `- Duration: ${durationSeconds}s`,
    '',
  ];

  if (failures.length > 0) {
    lines.push('## Failures', '');
    for (const failure of failures) {
      lines.push(`- **${failure.title}**: ${failure.error}`);
    }
    lines.push('');
  } else {
    lines.push('No failures. ✅', '');
  }

  return lines.join('\n');
}

async function buildAiNarrative(
  report: PlaywrightJsonResult,
  failures: FailingTest[],
): Promise<string | null> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return null;
  }

  const model = process.env.ANTHROPIC_MODEL ?? 'claude-sonnet-5';
  const prompt = `You are summarizing a Playwright E2E test run for a QA automation portfolio project.
Stats: ${JSON.stringify(report.stats)}
Failures: ${JSON.stringify(failures, null, 2)}

Write a concise (max 120 words) plain-English executive summary for a non-QA stakeholder:
what happened, how serious it is, and one concrete suggested next step. If there are no
failures, just note the suite is healthy and mention overall coverage confidence.`;

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model,
        max_tokens: 300,
        messages: [{ role: 'user', content: prompt }],
      }),
    });

    if (!response.ok) {
      return `_AI narrative unavailable (Anthropic API returned ${response.status})._`;
    }

    const data = (await response.json()) as {
      content?: Array<{ type: string; text?: string }>;
    };
    const text = data.content?.find((block) => block.type === 'text')?.text;
    return text ? `## AI Narrative\n\n${text.trim()}\n` : null;
  } catch (error) {
    return `_AI narrative unavailable (${(error as Error).message})._`;
  }
}

async function main() {
  const resultsPath = path.join(process.cwd(), 'test-results', 'results.json');
  let raw: string;
  try {
    raw = await readFile(resultsPath, 'utf-8');
  } catch {
    console.error(
      `Could not find ${resultsPath}. Run "npm test" first (it writes the JSON reporter output).`,
    );
    process.exitCode = 1;
    return;
  }

  const report: PlaywrightJsonResult = JSON.parse(raw);
  const failures = collectFailures(report.suites ?? []);

  const deterministic = buildDeterministicSummary(report, failures);
  const aiNarrative = await buildAiNarrative(report, failures);

  const finalReport = aiNarrative ? `${deterministic}\n${aiNarrative}` : deterministic;

  const outputPath = path.join(process.cwd(), 'ai', 'last-run-summary.md');
  await writeFile(outputPath, finalReport, 'utf-8');

  console.log(finalReport);
  console.log(`\nWritten to ${outputPath}`);
}

main();
