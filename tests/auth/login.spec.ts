import { test, expect } from '../../src/fixtures/pages.fixture';

test.describe('Login @auth @smoke', () => {
  // `registeredUser` is a fixture that signs up a throwaway account through the real
  // signup flow, so these tests never depend on a shared/seeded demo account.

  test('a registered user can log in and sees a personalised welcome message', async ({
    homePage,
    registeredUser,
  }) => {
    await homePage.login(registeredUser.username, registeredUser.password);

    expect(await homePage.isLoggedInAs(registeredUser.username)).toBe(true);
    await expect(homePage.logoutNavLink).toBeVisible();
  });

  test('logging out returns the navbar to its logged-out state', async ({
    homePage,
    loggedInUser,
  }) => {
    expect(await homePage.isLoggedInAs(loggedInUser.username)).toBe(true);

    await homePage.logout();

    await expect(homePage.loginNavLink).toBeVisible();
    await expect(homePage.signupNavLink).toBeVisible();
  });

  test('an incorrect password is rejected with an error alert', async ({
    homePage,
    registeredUser,
  }) => {
    const message = await homePage.loginExpectingError(registeredUser.username, 'wrong-password');

    expect(message).toMatch(/Wrong password/i);
  });

  test('a username that was never registered is rejected', async ({ homePage }) => {
    await homePage.goto();

    const message = await homePage.loginExpectingError(`does_not_exist_${Date.now()}`, 'whatever');

    expect(message).toMatch(/User does not exist/i);
  });
});
