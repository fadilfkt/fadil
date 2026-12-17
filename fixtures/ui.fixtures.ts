import { test as base, expect } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage';
import { InventoryPage } from '../pages/InventoryPage';
import { CartPage } from '../pages/CartPage';
import { CheckoutPage } from '../pages/CheckoutPage';
import users from '../test-data/users.json';

interface UiFixtures {
  loginPage: LoginPage;
  inventoryPage: InventoryPage;
  cartPage: CartPage;
  checkoutPage: CheckoutPage;
  /** An InventoryPage for a browser session already logged in as the standard user. */
  loggedIn: InventoryPage;
}

/**
 * Extends Playwright's `test` with ready-made page objects so specs stay short and declarative.
 */
export const test = base.extend<UiFixtures>({
  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },
  inventoryPage: async ({ page }, use) => {
    await use(new InventoryPage(page));
  },
  cartPage: async ({ page }, use) => {
    await use(new CartPage(page));
  },
  checkoutPage: async ({ page }, use) => {
    await use(new CheckoutPage(page));
  },
  loggedIn: async ({ page, loginPage }, use) => {
    const inventory = new InventoryPage(page);
    await loginPage.open();
    await loginPage.login(users.standard.username, users.standard.password);
    await inventory.expectLoaded();
    await use(inventory);
  },
});

export { expect };
