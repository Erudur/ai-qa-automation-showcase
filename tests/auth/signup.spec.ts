import { test, expect } from '../../src/fixtures/pages.fixture';
import { generateUser } from '../../src/utils/testData';

test.describe('Signup @auth @smoke', () => {
  test('a brand-new username can sign up successfully', async ({ homePage }) => {
    const user = generateUser();

    await homePage.goto();
    const message = await homePage.signup(user.username, user.password);

    expect(message).toMatch(/Sign up successful/i);
  });

  test('signing up twice with the same username is rejected', async ({ homePage }) => {
    const user = generateUser();

    await homePage.goto();
    const firstAttempt = await homePage.signup(user.username, user.password);
    expect(firstAttempt).toMatch(/Sign up successful/i);

    // demoblaze keeps no session between modal opens, so we can safely retry
    // on the same loaded page.
    const secondAttempt = await homePage.signup(user.username, user.password);
    expect(secondAttempt).toMatch(/This user already exist/i);
  });

  test('signup is rejected when the username field is left empty', async ({ homePage }) => {
    await homePage.goto();
    const message = await homePage.signup('', 'SomePassword123');

    expect(message).toMatch(/Please fill out Username and Password/i);
  });
});
