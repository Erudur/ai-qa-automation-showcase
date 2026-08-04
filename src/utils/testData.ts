/**
 * Test data generation for a shared public demo environment.
 *
 * demoblaze.com is a real, shared sandbox used by thousands of automation students and
 * courses simultaneously. Two consequences drive the design here:
 *
 * 1. Usernames must be unique per run, or "signup" fails with an already-exists alert.
 * 2. Tests must never depend on demo data that a stranger might have deleted/changed
 *    (e.g. a specific product's price), only on data our own run just created.
 */

function randomSuffix(): string {
  return `${Date.now()}${Math.floor(Math.random() * 10_000)}`;
}

export function uniqueUsername(prefix = 'qa_ai'): string {
  return `${prefix}_${randomSuffix()}`;
}

export interface TestUser {
  username: string;
  password: string;
}

export function generateUser(prefix?: string): TestUser {
  return {
    username: uniqueUsername(prefix),
    password: `P@ss_${randomSuffix()}`,
  };
}

export interface OrderDetails {
  name: string;
  country: string;
  city: string;
  card: string;
  month: string;
  year: string;
}

export function generateOrderDetails(): OrderDetails {
  return {
    name: 'Abel QA',
    country: 'Argentina',
    city: 'Buenos Aires',
    card: '4111111111111111',
    month: '12',
    year: '2030',
  };
}
