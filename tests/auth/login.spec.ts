import { test, expect } from '../../src/fixtures/pages.fixture';
import { generateUser, TestUser } from '../../src/utils/testData';

test.describe('Login @auth @smoke', () => {
  let user: TestUser;

  // Each test needs a guaranteed-to-exist account. Rather than depending on a
  // shared/seeded demo account (fragile on a public, shared demo instance),
  // we register a fresh throwaway user through the real signup flow first.
  test.beforeEach(async ({ homePage }) => {
    user = generateUser();
    await homePage.goto();
    const signupMessage = await homePage.signup(user.username, user.password);
    expect(signupMessage).toMatch(/Sign up successful/i);
  });

  test('a registered user can log in and sees a personalised welcome message', async ({
    homePage,
  }) => {
    await homePage.login(user.username, user.password);

    expect(await homePage.isLoggedInAs(user.username)).toBe(true);
    await expect(homePage.logoutNavLink).toBeVisible();
  });

  test('logging out returns the navbar to its logged-out state', async ({ homePage }) => {
    await homePage.login(user.username, user.password);
    await homePage.logout();

    await expect(homePage.loginNavLink).toBeVisible();
    await expect(homePage.signupNavLink).toBeVisible();
  });

  test('an incorrect password is rejected with an error alert', async ({ homePage }) => {
    const message = await homePage.loginExpectingError(user.username, 'wrong-password');

    expect(message).toMatch(/Wrong password/i);
  });

  test('a username that was never registered is rejected', async ({ homePage }) => {
    const message = await homePage.loginExpectingError(`does_not_exist_${Date.now()}`, 'whatever');

    expect(message).toMatch(/User does not exist/i);
  });
});
