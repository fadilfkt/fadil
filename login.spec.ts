import { test as uiTest, expect as uiExpect } from './qa-security-automation-framework/fixtures/ui.fixtures';
import { test as apiTest, expect as apiExpect } from './qa-security-automation-framework/fixtures/api.fixtures';
import usersData from './qa-security-automation-framework/test-data/users.json';
import productsData from './qa-security-automation-framework/test-data/products.json';
import checkoutDataValue from './qa-security-automation-framework/test-data/checkout.json';
import payloadsData from './qa-security-automation-framework/test-data/payloads.json';
import { formatPrice as formatPriceValue, round2 as round2Value, sum as sumValues } from './qa-security-automation-framework/utils/helpers';
import { ENV as envConfig } from './qa-security-automation-framework/utils/env';
import {
  auditSecurityHeaders as auditSecurityHeadersValue,
  findLeaks as findLeaksValue,
  recordFindings as recordFindingsValue,
} from './qa-security-automation-framework/utils/security';
import type { Finding } from './qa-security-automation-framework/utils/security';
import {
  commentSchema as commentSchemaValue,
  currentUserSchema as currentUserSchemaValue,
  expectValidSchema as expectValidSchemaValue,
  postSchema as postSchemaValue,
  productPageSchema as productPageSchemaValue,
  productSchema as productSchemaValue,
  tokenSchema as tokenSchemaValue,
  userSchema as userSchemaValue,
} from './qa-security-automation-framework/utils/schemas';

{
  const test = uiTest;
  const expect = uiExpect;
  const users = usersData;

test.describe('Login', () => {
  test.beforeEach(async ({ loginPage }) => {
    await loginPage.open();
  });

  test('UI-LOGIN-01 standard user can log in and lands on the products page @smoke', async ({
    loginPage,
    inventoryPage,
  }) => {
    await loginPage.login(users.standard.username, users.standard.password);
    await inventoryPage.expectLoaded();
  });

  // Data-driven negative tests: UI-LOGIN-02 .. UI-LOGIN-06 (see test-data/users.json)
  for (const tc of users.invalidLogins) {
    test(`${tc.id} login is rejected: ${tc.name} @regression`, async ({ loginPage, page }) => {
      await loginPage.login(tc.username, tc.password);
      await loginPage.expectError(tc.error);
      await expect(page).not.toHaveURL(/inventory\.html/);
    });
  }

  test('UI-LOGIN-07 locked-out user sees a lock message and cannot log in @smoke', async ({
    loginPage,
    page,
  }) => {
    await loginPage.login(users.locked.username, users.locked.password);
    await loginPage.expectError('this user has been locked out');
    await expect(page).not.toHaveURL(/inventory\.html/);
  });

  test('UI-LOGIN-08 password field masks the characters typed @regression', async ({ loginPage }) => {
    await loginPage.passwordInput.fill('secret_sauce');
    await expect(loginPage.passwordInput).toHaveAttribute('type', 'password');
  });

  test('UI-LOGIN-09 form can be submitted with the Enter key @regression', async ({
    loginPage,
    inventoryPage,
  }) => {
    await loginPage.usernameInput.fill(users.standard.username);
    await loginPage.passwordInput.fill(users.standard.password);
    await loginPage.passwordInput.press('Enter');
    await inventoryPage.expectLoaded();
  });

  test('UI-LOGIN-10 performance_glitch_user can still log in despite the artificial delay @regression', async ({
    loginPage,
    page,
  }) => {
    test.slow(); // the demo user is intentionally delayed
    await loginPage.login(users.performance.username, users.performance.password);
    await expect(page).toHaveURL(/inventory\.html/, { timeout: 20_000 });
  });

  test('UI-LOGIN-11 opening a protected page without logging in redirects to login @smoke', async ({
    loginPage,
    page,
  }) => {
    await page.goto('/inventory.html');
    await expect(loginPage.loginButton).toBeVisible();
    await loginPage.expectError(/logged in/i);
  });

  test('UI-LOGIN-12 user can retry after entering invalid credentials @regression', async ({
    loginPage,
    inventoryPage,
  }) => {
    await loginPage.login(users.standard.username, 'wrong_password');
    await loginPage.expectError(/do not match/i);
    await loginPage.login(users.standard.username, users.standard.password);
    await inventoryPage.expectLoaded();
  });
});
}

{
  const test = uiTest;
  const expect = uiExpect;
  const products = productsData;
  const formatPrice = formatPriceValue;

const byName = [...products].sort((a, b) => a.name.localeCompare(b.name));
const byPrice = [...products].sort((a, b) => a.price - b.price);

// Data-driven sort checks: UI-INV-02 .. UI-INV-05
const sortCases = [
  { id: 'UI-INV-02', option: 'az', label: 'Name (A to Z)', names: byName.map((p) => p.name) },
  { id: 'UI-INV-03', option: 'za', label: 'Name (Z to A)', names: [...byName].reverse().map((p) => p.name) },
  { id: 'UI-INV-04', option: 'lohi', label: 'Price (low to high)', prices: byPrice.map((p) => formatPrice(p.price)) },
  { id: 'UI-INV-05', option: 'hilo', label: 'Price (high to low)', prices: [...byPrice].reverse().map((p) => formatPrice(p.price)) },
] as const;

test.describe('Inventory', () => {
  test('UI-INV-01 catalogue shows all six products with name, price and image @smoke', async ({ loggedIn }) => {
    await expect(loggedIn.items).toHaveCount(products.length);
    const names = await loggedIn.getProductNames();
    expect([...names].sort()).toEqual(products.map((p) => p.name).sort());
    for (const product of products) {
      const card = loggedIn.itemByName(product.name);
      await expect(card.getByTestId('inventory-item-price')).toHaveText(formatPrice(product.price));
      await expect(card.getByRole('img')).toBeVisible();
    }
  });

  for (const tc of sortCases) {
    test(`${tc.id} products can be sorted by ${tc.label} @regression`, async ({ loggedIn }) => {
      await loggedIn.sortBy(tc.option);
      if ('names' in tc) {
        await expect(loggedIn.itemNames).toHaveText([...tc.names]);
      } else {
        await expect(loggedIn.itemPrices).toHaveText([...tc.prices]);
      }
    });
  }

  test('UI-INV-06 product details page opens from the product name @regression', async ({ loggedIn, page }) => {
    const backpack = products[0];
    await loggedIn.openProduct(backpack.name);
    await expect(page).toHaveURL(/inventory-item\.html\?id=\d+/);
    await expect(page.getByTestId('inventory-item-name')).toHaveText(backpack.name);
    await expect(page.getByTestId('inventory-item-price')).toHaveText(formatPrice(backpack.price));
    await page.getByTestId('back-to-products').click();
    await loggedIn.expectLoaded();
  });

  test('UI-INV-07 cart badge reflects items added and removed from the listing @smoke', async ({ loggedIn }) => {
    await loggedIn.addMany([products[0].name, products[1].name, products[2].name]);
    await expect(loggedIn.cartBadge).toHaveText('3');
    await loggedIn.removeFromCart(products[1].name);
    await expect(loggedIn.cartBadge).toHaveText('2');
  });

  test('UI-INV-08 Add to cart button switches to Remove once the item is added @regression', async ({
    loggedIn,
  }) => {
    const card = loggedIn.itemByName(products[0].name);
    await loggedIn.addToCart(products[0].name);
    await expect(card.getByRole('button', { name: 'Remove' })).toBeVisible();
    await expect(card.getByRole('button', { name: 'Add to cart' })).toBeHidden();
  });

  test('UI-INV-09 catalogue uses name ascending order by default @regression', async ({ loggedIn }) => {
    await expect(loggedIn.itemNames).toHaveText(byName.map((product) => product.name));
  });

  test('UI-INV-10 product details show a description and add-to-cart action @regression', async ({
    loggedIn,
    page,
  }) => {
    const product = products[0];
    await loggedIn.openProduct(product.name);
    await expect(page.getByTestId('inventory-item-desc')).toHaveText(/.+/);
    await expect(page.getByRole('button', { name: 'Add to cart' })).toBeVisible();
  });
});
}

{
  const test = uiTest;
  const expect = uiExpect;
  const products = productsData;
  const formatPrice = formatPriceValue;

const [backpack, bikeLight, boltShirt] = products;

test.describe('Cart', () => {
  test('UI-CART-01 an added item appears in the cart with its name and price @smoke', async ({
    loggedIn,
    cartPage,
  }) => {
    await loggedIn.addToCart(backpack.name);
    await loggedIn.openCart();
    await cartPage.expectLoaded();
    await expect(cartPage.itemNames).toHaveText([backpack.name]);
    await expect(cartPage.itemPrices).toHaveText([formatPrice(backpack.price)]);
  });

  test('UI-CART-02 multiple items are all listed in the cart @regression', async ({ loggedIn, cartPage }) => {
    const chosen = [backpack.name, bikeLight.name, boltShirt.name];
    await loggedIn.addMany(chosen);
    await loggedIn.openCart();
    await expect(cartPage.items).toHaveCount(chosen.length);
    expect((await cartPage.itemNames.allTextContents()).sort()).toEqual([...chosen].sort());
  });

  test('UI-CART-03 removing items from the cart updates the list and the badge @smoke', async ({
    loggedIn,
    cartPage,
  }) => {
    await loggedIn.addMany([backpack.name, bikeLight.name]);
    await loggedIn.openCart();
    await cartPage.removeItem(backpack.name);
    await expect(cartPage.items).toHaveCount(1);
    await expect(cartPage.cartBadge).toHaveText('1');
    await cartPage.removeItem(bikeLight.name);
    await expect(cartPage.items).toHaveCount(0);
    await expect(cartPage.cartBadge).toBeHidden();
  });

  test('UI-CART-04 cart contents persist after navigating away and back @regression', async ({
    loggedIn,
    cartPage,
  }) => {
    await loggedIn.addToCart(backpack.name);
    await loggedIn.openCart();
    await cartPage.continueShopping();
    await loggedIn.expectLoaded();
    await loggedIn.openCart();
    await expect(cartPage.itemNames).toHaveText([backpack.name]);
    await expect(cartPage.cartBadge).toHaveText('1');
  });

  test('UI-CART-05 Continue Shopping returns to the product list @regression', async ({
    loggedIn,
    cartPage,
  }) => {
    await loggedIn.openCart();
    await cartPage.continueShopping();
    await loggedIn.expectLoaded();
  });

  test('UI-CART-06 an empty cart shows no items and no badge @regression', async ({ loggedIn, cartPage }) => {
    await loggedIn.openCart();
    await expect(cartPage.items).toHaveCount(0);
    await expect(cartPage.cartBadge).toBeHidden();
  });

  test('UI-CART-07 cart contents and badge persist after a page reload @regression', async ({
    loggedIn,
    cartPage,
    page,
  }) => {
    const chosen = [backpack.name, bikeLight.name];
    await loggedIn.addMany(chosen);
    await loggedIn.openCart();
    await page.reload();
    await cartPage.expectLoaded();
    await expect(cartPage.itemNames).toHaveText(chosen);
    await expect(cartPage.cartBadge).toHaveText('2');
  });

  test('UI-CART-08 browser Back preserves the cart contents @regression', async ({
    loggedIn,
    cartPage,
    page,
  }) => {
    await loggedIn.addToCart(backpack.name);
    await loggedIn.openCart();
    await cartPage.expectLoaded();
    await page.goBack();
    await loggedIn.expectLoaded();
    await expect(loggedIn.cartBadge).toHaveText('1');
    await loggedIn.openCart();
    await expect(cartPage.itemNames).toHaveText([backpack.name]);
  });
});
}

{
  const test = uiTest;
  const expect = uiExpect;
  const products = productsData;
  const checkoutData = checkoutDataValue;
  const round2 = round2Value;
  const sum = sumValues;

const [backpack, bikeLight, , , onesie] = products;
const THANK_YOU = 'Thank you for your order!';

test.describe('Checkout', () => {
  test('UI-CHK-01 user can complete a purchase of one item end to end @smoke', async ({
    loggedIn,
    cartPage,
    checkoutPage,
    page,
  }) => {
    await loggedIn.addToCart(backpack.name);
    await loggedIn.openCart();
    await cartPage.checkout();
    await checkoutPage.continueToOverview(checkoutData.defaultCustomer);
    await expect(checkoutPage.overviewItems).toHaveCount(1);
    await expect(checkoutPage.overviewItems.first()).toContainText(backpack.name);
    await checkoutPage.finish();
    await expect(page).toHaveURL(/checkout-complete\.html/);
    await expect(checkoutPage.completeHeader).toHaveText(THANK_YOU);
  });

  test('UI-CHK-02 user can complete a purchase of several items @regression', async ({
    loggedIn,
    cartPage,
    checkoutPage,
  }) => {
    await loggedIn.addMany([backpack.name, bikeLight.name, onesie.name]);
    await loggedIn.openCart();
    await cartPage.checkout();
    await checkoutPage.continueToOverview(checkoutData.defaultCustomer);
    await expect(checkoutPage.overviewItems).toHaveCount(3);
    await checkoutPage.finish();
    await expect(checkoutPage.completeHeader).toHaveText(THANK_YOU);
  });

  // Data-driven validation: UI-CHK-03 .. UI-CHK-05 (see test-data/checkout.json)
  for (const tc of checkoutData.invalidCustomers) {
    test(`${tc.id} checkout validation: ${tc.name} @regression`, async ({
      loggedIn,
      cartPage,
      checkoutPage,
      page,
    }) => {
      await loggedIn.addToCart(backpack.name);
      await loggedIn.openCart();
      await cartPage.checkout();
      await checkoutPage.fillCustomer(tc);
      await checkoutPage.continueButton.click();
      await expect(checkoutPage.errorMessage).toContainText(tc.error);
      await expect(page).toHaveURL(/checkout-step-one\.html/);
    });
  }

  test('UI-CHK-06 order summary totals are calculated correctly @smoke', async ({
    loggedIn,
    cartPage,
    checkoutPage,
  }) => {
    const chosen = [backpack, bikeLight];
    await loggedIn.addMany(chosen.map((p) => p.name));
    await loggedIn.openCart();
    await cartPage.checkout();
    await checkoutPage.continueToOverview(checkoutData.defaultCustomer);

    const subtotal = await checkoutPage.getSubtotal();
    const tax = await checkoutPage.getTax();
    const total = await checkoutPage.getTotal();

    expect(subtotal).toBeCloseTo(sum(chosen.map((p) => p.price)), 2);
    expect(tax).toBeGreaterThan(0);
    expect(total).toBeCloseTo(round2(subtotal + tax), 2);
  });

  test('UI-CHK-07 cancelling on the information step returns to the cart @regression', async ({
    loggedIn,
    cartPage,
    checkoutPage,
  }) => {
    await loggedIn.addToCart(backpack.name);
    await loggedIn.openCart();
    await cartPage.checkout();
    await checkoutPage.cancelButton.click();
    await cartPage.expectLoaded();
    await expect(cartPage.items).toHaveCount(1);
  });

  test('UI-CHK-08 cancelling on the overview step returns to the product list @regression', async ({
    loggedIn,
    cartPage,
    checkoutPage,
  }) => {
    await loggedIn.addToCart(backpack.name);
    await loggedIn.openCart();
    await cartPage.checkout();
    await checkoutPage.continueToOverview(checkoutData.defaultCustomer);
    await checkoutPage.cancelButton.click();
    await loggedIn.expectLoaded();
  });

  // Data-driven valid customers: UI-CHK-09 .. UI-CHK-10
  for (const customer of checkoutData.validCustomers) {
    test(`${customer.id} purchase succeeds for: ${customer.name} @regression`, async ({
      loggedIn,
      cartPage,
      checkoutPage,
    }) => {
      await loggedIn.addToCart(onesie.name);
      await loggedIn.openCart();
      await cartPage.checkout();
      await checkoutPage.continueToOverview(customer);
      await checkoutPage.finish();
      await expect(checkoutPage.completeHeader).toHaveText(THANK_YOU);
    });
  }

  test('UI-CHK-11 cart is empty after an order is completed @regression', async ({
    loggedIn,
    cartPage,
    checkoutPage,
  }) => {
    await loggedIn.addToCart(backpack.name);
    await loggedIn.openCart();
    await cartPage.checkout();
    await checkoutPage.continueToOverview(checkoutData.defaultCustomer);
    await checkoutPage.finish();
    await checkoutPage.backHomeButton.click();
    await loggedIn.expectLoaded();
    await expect(loggedIn.cartBadge).toBeHidden();
  });

  test('UI-CHK-12 checkout can continue after correcting a validation error @regression', async ({
    loggedIn,
    cartPage,
    checkoutPage,
    page,
  }) => {
    await loggedIn.addToCart(backpack.name);
    await loggedIn.openCart();
    await cartPage.checkout();
    await checkoutPage.fillCustomer({ ...checkoutData.defaultCustomer, postalCode: '' });
    await checkoutPage.continueButton.click();
    await expect(checkoutPage.errorMessage).toContainText('Postal Code is required');
    await checkoutPage.continueToOverview(checkoutData.defaultCustomer);
    await expect(page).toHaveURL(/checkout-step-two\.html/);
  });
});
}

{
  const test = uiTest;
  const expect = uiExpect;
  const products = productsData;

test.describe('Navigation and session', () => {
  test('UI-NAV-01 menu offers All Items, About, Logout and Reset App State @regression', async ({
    loggedIn,
  }) => {
    await loggedIn.menu.open();
    await expect(loggedIn.menu.allItems).toHaveText('All Items');
    await expect(loggedIn.menu.about).toHaveText('About');
    await expect(loggedIn.menu.logoutLink).toHaveText('Logout');
    await expect(loggedIn.menu.resetLink).toHaveText('Reset App State');
  });

  test('UI-NAV-02 user can log out and is returned to the login page @smoke', async ({
    loggedIn,
    loginPage,
    page,
  }) => {
    await loggedIn.menu.logout();
    await expect(loginPage.loginButton).toBeVisible();
    await expect(page).not.toHaveURL(/inventory\.html/);
  });

  test('UI-NAV-03 Reset App State empties the cart @regression', async ({ loggedIn }) => {
    await loggedIn.addMany([products[0].name, products[1].name]);
    await expect(loggedIn.cartBadge).toHaveText('2');
    await loggedIn.menu.resetAppState();
    await expect(loggedIn.cartBadge).toBeHidden();
  });

  test('UI-NAV-04 cart icon opens the cart page @regression', async ({ loggedIn, cartPage }) => {
    await loggedIn.openCart();
    await cartPage.expectLoaded();
  });

  test('UI-NAV-05 All Items link returns to the product list from the cart @regression', async ({
    loggedIn,
    cartPage,
  }) => {
    await loggedIn.openCart();
    await cartPage.menu.goToAllItems();
    await loggedIn.expectLoaded();
  });

  test('UI-NAV-06 Reset App State empties the cart @regression', async ({ loggedIn, cartPage }) => {
    await loggedIn.addToCart(products[0].name);
    await loggedIn.menu.resetAppState();
    await expect(loggedIn.cartBadge).toBeHidden();
    await loggedIn.openCart();
    await expect(cartPage.items).toHaveCount(0);
  });
});
}

{
  const test = uiTest;
  const expect = uiExpect;
  const users = usersData;
  const findLeaks = findLeaksValue;

test.describe('Session management and access control', () => {
  test('SEC-SESS-01 logging out ends the session: protected pages are no longer reachable @security @smoke', async ({
    page,
    context,
    loggedIn,
    loginPage,
  }) => {
    await loggedIn.menu.logout();
    await expect(loginPage.loginButton).toBeVisible();

    // The session cookie must not still carry the user identity
    const cookies = await context.cookies();
    expect(cookies.some((c) => c.value === users.standard.username)).toBe(false);

    await page.goto('/inventory.html');
    await expect(loginPage.loginButton).toBeVisible();
    await expect(loggedIn.items).toHaveCount(0);
  });

  test('SEC-SESS-02 browser Back after logout does not reveal protected content @security @regression', async ({
    page,
    loggedIn,
    loginPage,
  }) => {
    await loggedIn.menu.logout();
    await expect(loginPage.loginButton).toBeVisible();
    await page.goBack();
    await expect(loginPage.loginButton).toBeVisible();
    await expect(loggedIn.items).toHaveCount(0);
  });

  // Data-driven access control checks: SEC-SESS-03 .. SEC-SESS-05
  const protectedRoutes = [
    { id: 'SEC-SESS-03', path: '/inventory.html' },
    { id: 'SEC-SESS-04', path: '/cart.html' },
    { id: 'SEC-SESS-05', path: '/checkout-step-one.html' },
  ];
  for (const route of protectedRoutes) {
    test(`${route.id} ${route.path} cannot be opened without authentication @security @smoke`, async ({
      page,
      loginPage,
    }) => {
      await page.goto(route.path);
      await expect(loginPage.loginButton).toBeVisible();
      await loginPage.expectError(/logged in/i);
    });
  }

  test('SEC-ENUM-01 login errors do not reveal whether a username exists @security @regression', async ({
    loginPage,
  }) => {
    await loginPage.open();
    await loginPage.login(users.standard.username, 'wrong-password-1');
    await expect(loginPage.errorMessage).toBeVisible();
    const knownUserMessage = (await loginPage.errorMessage.innerText()).trim();

    await loginPage.open(); // reload so the previous error cannot be mistaken for the new one
    await loginPage.login('no_such_user_exists', 'wrong-password-1');
    await expect(loginPage.errorMessage).toBeVisible();
    const unknownUserMessage = (await loginPage.errorMessage.innerText()).trim();

    expect(unknownUserMessage, 'error text must be identical for known and unknown users').toBe(knownUserMessage);
  });

  test('SEC-ERR-02 error messages for malicious input contain no technical details @security @regression', async ({
    loginPage,
  }) => {
    const inputs = ["'", '"; DROP TABLE users;--', '../../etc/passwd', '%00', 'A'.repeat(5_000)];
    for (const input of inputs) {
      await loginPage.open(); // fresh page per input
      await loginPage.login(input, input);
      await expect(loginPage.errorMessage).toBeVisible();
      const text = await loginPage.errorMessage.innerText();
      const leaks = findLeaks(text);
      expect(leaks, `Leakage in error for input "${input.slice(0, 20)}": ${leaks.join(', ')}`).toEqual([]);
    }
  });
});
}

{
  const test = uiTest;
  const expect = uiExpect;
  const payloads = payloadsData;
  const users = usersData;
  const checkoutData = checkoutDataValue;
  const products = productsData;

/**
 * Safe, non-destructive input-handling checks: a small set of well-known payloads is typed into
 * the public demo app's own forms. Nothing is brute-forced or sent to third-party systems.
 */
test.describe('XSS input handling', () => {
  for (const tc of payloads.xss) {
    test(`${tc.id} XSS payload (${tc.name}) in the login form is not executed @security @regression`, async ({
      page,
      loginPage,
    }) => {
      let dialogSeen = false;
      page.on('dialog', async (dialog) => {
        dialogSeen = true;
        await dialog.dismiss();
      });

      await loginPage.open();
      await loginPage.login(tc.payload, tc.payload);
      await expect(loginPage.errorMessage).toBeVisible();

      expect(dialogSeen, 'no JavaScript dialog may open').toBe(false);
      expect(await page.evaluate(() => (window as unknown as { __xss?: number }).__xss)).toBeUndefined();
      // Any echoed input must be rendered as text, never parsed into elements
      await expect(loginPage.errorMessage.locator('script, img')).toHaveCount(0);
      await expect(loginPage.errorMessage).not.toContainText(tc.payload);
    });
  }

  test('SEC-XSS-04 XSS payload in checkout fields is not executed on the overview page @security @regression', async ({
    page,
    loggedIn,
    cartPage,
    checkoutPage,
  }) => {
    let dialogSeen = false;
    page.on('dialog', async (dialog) => {
      dialogSeen = true;
      await dialog.dismiss();
    });

    const payload = payloads.xss[1].payload;
    await loggedIn.addToCart(products[0].name);
    await loggedIn.openCart();
    await cartPage.checkout();
    await checkoutPage.continueToOverview({ firstName: payload, lastName: payload, postalCode: checkoutData.defaultCustomer.postalCode });
    await checkoutPage.finish();

    expect(dialogSeen).toBe(false);
    expect(await page.evaluate(() => (window as unknown as { __xss?: number }).__xss)).toBeUndefined();
  });
});

test.describe('SQL injection input handling', () => {
  for (const tc of payloads.sqli) {
    test(`${tc.id} SQLi payload (${tc.name}) does not bypass authentication @security @smoke`, async ({
      page,
      loginPage,
    }) => {
      await loginPage.open();

      // Payload as username
      await loginPage.login(tc.payload, users.standard.password);
      await loginPage.expectError(/do not match|required/i);
      await expect(page).not.toHaveURL(/inventory\.html/);

      // Payload as password for a real username (fresh page so a stale error cannot satisfy the check)
      await loginPage.open();
      await loginPage.login(users.standard.username, tc.payload);
      await loginPage.expectError(/do not match|required/i);
      await expect(page).not.toHaveURL(/inventory\.html/);
    });
  }
});
}

{
  const test = apiTest;
  const expect = apiExpect;
  const ENV = envConfig;
  const auditSecurityHeaders = auditSecurityHeadersValue;
  const findLeaks = findLeaksValue;
  const recordFindings = recordFindingsValue;

/**
 * Passive, non-destructive HTTP-level checks. Only ordinary GET requests (plus one TRACE probe)
 * are sent to the application under test.
 */
test.describe('Transport and HTTP-level security', () => {
  test('SEC-TLS-01 site is served over HTTPS @security @smoke', async ({ request }) => {
    test.skip(ENV.isLocalTarget, 'TLS checks do not apply to a local HTTP target');
    const res = await request.get('/');
    expect(res.ok()).toBe(true);
    expect(res.url()).toMatch(/^https:\/\//);
  });

  test('SEC-TLS-02 plain HTTP is redirected to HTTPS (or not served at all) @security @regression', async ({
    playwright,
  }) => {
    test.skip(ENV.isLocalTarget, 'TLS checks do not apply to a local HTTP target');
    const httpUrl = ENV.baseUrl.replace(/^https:/, 'http:');
    const ctx = await playwright.request.newContext();
    try {
      const res = await ctx.get(httpUrl, { maxRedirects: 0, failOnStatusCode: false, timeout: 10_000 });
      if ([301, 302, 307, 308].includes(res.status())) {
        expect(res.headers()['location'] ?? '').toMatch(/^https:\/\//);
      } else {
        // Anything other than a normal page over HTTP is acceptable (e.g. 403/426)
        expect(res.status(), 'HTTP must not serve the application directly').not.toBe(200);
      }
    } catch {
      // Connection refused/timed out: port 80 is closed, i.e. HTTPS-only. That is a pass.
      test.info().annotations.push({ type: 'note', description: 'HTTP port not reachable - HTTPS only' });
    } finally {
      await ctx.dispose();
    }
  });

  test('SEC-HDR-01 recommended security headers are present @security @regression', async ({ request }) => {
    const res = await request.get('/');
    const findings = auditSecurityHeaders(res.headers(), { https: res.url().startsWith('https://') });
    await recordFindings(findings);
  });

  test('SEC-HDR-02 security headers that ARE sent carry strong values @security @regression', async ({
    request,
  }) => {
    const h = (await request.get('/')).headers();
    const findings: Finding[] = [];

    const hsts = h['strict-transport-security'];
    if (hsts) {
      const maxAge = Number(/max-age=(\d+)/i.exec(hsts)?.[1] ?? 0);
      if (maxAge < 15_552_000) {
        findings.push({ id: 'VAL-HSTS', severity: 'low', title: 'Weak HSTS max-age', detail: `${hsts} (< 180 days)` });
      }
    }
    const xfo = h['x-frame-options'];
    if (xfo && !/^(deny|sameorigin)$/i.test(xfo.trim())) {
      findings.push({ id: 'VAL-XFO', severity: 'low', title: 'Unexpected X-Frame-Options', detail: xfo });
    }
    const csp = h['content-security-policy'];
    if (csp && /unsafe-eval/i.test(csp)) {
      findings.push({ id: 'VAL-CSP', severity: 'medium', title: "CSP allows 'unsafe-eval'", detail: csp });
    }
    await recordFindings(findings);
  });

  test('SEC-HDR-03 the page cannot be framed by other origins (clickjacking) @security @regression', async ({
    request,
  }) => {
    const h = (await request.get('/')).headers();
    const protectedFromFraming =
      Boolean(h['x-frame-options']) || /frame-ancestors/i.test(h['content-security-policy'] ?? '');
    const findings: Finding[] = protectedFromFraming
      ? []
      : [{ id: 'CLICKJACK', severity: 'medium', title: 'No framing protection', detail: 'Neither X-Frame-Options nor CSP frame-ancestors is set' }];
    await recordFindings(findings);
  });

  test('SEC-HDR-04 response headers do not disclose server software versions @security @regression', async ({
    request,
  }) => {
    const h = (await request.get('/')).headers();
    const findings: Finding[] = [];
    for (const name of ['server', 'x-powered-by', 'x-aspnet-version', 'x-aspnetmvc-version']) {
      const value = h[name];
      if (value && /\d+\.\d+/.test(value)) {
        findings.push({ id: `DISC-${name}`, severity: 'low', title: `Version disclosed in ${name}`, detail: value });
      }
    }
    await recordFindings(findings);
  });

  test('SEC-HDR-05 CORS does not trust arbitrary origins with credentials @security @regression', async ({
    request,
  }) => {
    const evil = 'https://evil.example';
    const h = (await request.get('/', { headers: { Origin: evil } })).headers();
    const allowOrigin = h['access-control-allow-origin'];
    const allowCreds = h['access-control-allow-credentials'] === 'true';
    const unsafe = allowCreds && (allowOrigin === evil || allowOrigin === '*');
    expect(unsafe, `ACAO=${allowOrigin} ACAC=${allowCreds}`).toBe(false);
  });

  test('SEC-HDR-06 HTTP TRACE does not echo the request back @security @regression', async ({ request }) => {
    const res = await request.fetch('/', { method: 'TRACE', failOnStatusCode: false });
    expect(res.headers()['content-type'] ?? '').not.toContain('message/http');
    expect(await res.text()).not.toMatch(/^TRACE \//m);
  });

  test('SEC-ERR-01 unknown URLs do not leak stack traces or server paths @security @regression', async ({
    request,
  }) => {
    const res = await request.get(`/no-such-page-${Date.now()}`, { failOnStatusCode: false });
    expect(res.status()).toBeLessThan(500);
    const leaks = findLeaks(await res.text());
    expect(leaks, `Leakage patterns found: ${leaks.join(', ')}`).toEqual([]);
  });
});
}

{
  const test = uiTest;
  const expect = uiExpect;
  const users = usersData;
  const recordFindings = recordFindingsValue;

test.describe('Client-side storage and cookies', () => {
  test('SEC-CKE-01 cookies set after login carry Secure, HttpOnly and SameSite flags @security @regression', async ({
    context,
    loggedIn,
    baseURL,
  }) => {
    await expect(loggedIn.title).toBeVisible();
    const cookies = await context.cookies(baseURL);
    const isHttps = (baseURL ?? '').startsWith('https://');
    const findings: Finding[] = [];

    for (const cookie of cookies) {
      if (isHttps && !cookie.secure) {
        findings.push({ id: `CKE-SECURE-${cookie.name}`, severity: 'medium', title: `Cookie "${cookie.name}" lacks Secure`, detail: 'Cookie may be sent over plain HTTP.' });
      }
      if (!cookie.httpOnly) {
        findings.push({ id: `CKE-HTTPONLY-${cookie.name}`, severity: 'medium', title: `Cookie "${cookie.name}" lacks HttpOnly`, detail: 'Cookie is readable by JavaScript (XSS impact).' });
      }
      if (cookie.sameSite === 'None') {
        findings.push({ id: `CKE-SAMESITE-${cookie.name}`, severity: 'low', title: `Cookie "${cookie.name}" has SameSite=None`, detail: 'Cookie is sent on cross-site requests (CSRF exposure).' });
      }
    }
    await recordFindings(findings);
  });

  test('SEC-CKE-02 passwords are never stored in cookies or web storage @security @smoke', async ({
    page,
    context,
    loggedIn,
    baseURL,
  }) => {
    await expect(loggedIn.title).toBeVisible();
    const cookies = await context.cookies(baseURL);
    const storage = await page.evaluate(() => ({
      local: JSON.stringify(Object.entries(localStorage)),
      session: JSON.stringify(Object.entries(sessionStorage)),
    }));

    const haystack = JSON.stringify(cookies) + storage.local + storage.session;
    expect(haystack).not.toContain(users.standard.password);
  });
});
}

{
  const test = apiTest;
  const expect = apiExpect;
  const ENV = envConfig;
  const currentUserSchema = currentUserSchemaValue;
  const expectValidSchema = expectValidSchemaValue;
  const productPageSchema = productPageSchemaValue;
  const productSchema = productSchemaValue;
  const tokenSchema = tokenSchemaValue;

/**
 * Authentication and protected-endpoint tests against the Practice Software Testing API.
 * Serial mode keeps the number of login calls low and polite to the public demo service.
 */
test.describe('Shop API - authentication', () => {
  test.describe.configure({ mode: 'serial' });

  test('API-AUTH-01 valid credentials return a bearer token @smoke', async ({ shopApi }) => {
    const res = await shopApi.post('/users/login', { data: ENV.shopUser });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expectValidSchema(body, tokenSchema, 'login response');
    expect(body.token_type.toLowerCase()).toBe('bearer');
  });

  test('API-AUTH-02 wrong password is rejected with 401 @smoke', async ({ shopApi }) => {
    const res = await shopApi.post('/users/login', {
      data: { email: ENV.shopUser.email, password: 'definitely-wrong-password' },
    });
    expect(res.status()).toBe(401);
    expect((await res.json()).access_token).toBeUndefined();
  });

  test('API-AUTH-03 unknown user is rejected with 401 @regression', async ({ shopApi }) => {
    const res = await shopApi.post('/users/login', {
      data: { email: 'nobody@example.invalid', password: 'whatever123' },
    });
    expect(res.status()).toBe(401);
  });

  test('API-AUTH-04 missing credentials return a client error, not a server error @regression', async ({
    shopApi,
  }) => {
    const res = await shopApi.post('/users/login', { data: {} });
    expect(res.status()).toBeGreaterThanOrEqual(400);
    expect(res.status()).toBeLessThan(500);
  });

  test('API-AUTH-05 a valid token grants access to the current user profile @smoke', async ({
    shopApi,
    shopToken,
  }) => {
    const res = await shopApi.get('/users/me', { headers: { Authorization: `Bearer ${shopToken}` } });
    expect(res.status()).toBe(200);
    const me = await res.json();
    expectValidSchema(me, currentUserSchema, 'current user');
    expect(me.email).toBe(ENV.shopUser.email);
  });

  test('API-AUTH-06 protected endpoint without a token returns 401 @smoke', async ({ shopApi }) => {
    const res = await shopApi.get('/users/me');
    expect(res.status()).toBe(401);
  });

  test('API-AUTH-07 protected endpoint with a malformed token returns 401 @regression', async ({ shopApi }) => {
    const res = await shopApi.get('/users/me', { headers: { Authorization: 'Bearer not.a.real.token' } });
    expect(res.status()).toBe(401);
  });

  test('API-AUTH-08 authenticated profile does not expose credential fields @security @regression', async ({
    shopApi,
    shopToken,
  }) => {
    const res = await shopApi.get('/users/me', { headers: { Authorization: `Bearer ${shopToken}` } });
    expect(res.status()).toBe(200);
    const profile = (await res.json()) as Record<string, unknown>;
    for (const field of ['password', 'password_confirmation', 'access_token', 'refresh_token']) {
      expect(profile).not.toHaveProperty(field);
    }
  });
});

test.describe('Shop API - catalogue', () => {
  test('API-PROD-01 GET /products returns a paginated list matching the schema @smoke', async ({ shopApi }) => {
    const res = await shopApi.get('/products', { params: { page: 1 } });
    expect(res.status()).toBe(200);
    expectValidSchema(await res.json(), productPageSchema, 'product page');
  });

  test('API-PROD-02 GET /products/{id} returns the product that was listed @regression', async ({ shopApi }) => {
    const list = await (await shopApi.get('/products', { params: { page: 1 } })).json();
    const first = list.data[0];
    const res = await shopApi.get(`/products/${first.id}`);
    expect(res.status()).toBe(200);
    const product = await res.json();
    expectValidSchema(product, productSchema, 'product');
    expect(product.id).toBe(first.id);
    expect(product.name).toBe(first.name);
  });

  test('API-PROD-03 GET an unknown product id returns a client error @regression', async ({ shopApi }) => {
    const res = await shopApi.get('/products/00000000000000000000000000');
    expect(res.status()).toBeGreaterThanOrEqual(400);
    expect(res.status()).toBeLessThan(500);
  });

  test('API-PROD-04 reference data endpoints (brands, categories) return arrays @regression', async ({
    shopApi,
  }) => {
    for (const path of ['/brands', '/categories']) {
      const res = await shopApi.get(path);
      expect(res.status(), path).toBe(200);
      const body = await res.json();
      expect(Array.isArray(body), `${path} should return an array`).toBe(true);
      expect(body.length, `${path} should not be empty`).toBeGreaterThan(0);
    }
  });

  test('API-PROD-05 page two returns a distinct product page @regression', async ({ shopApi }) => {
    const firstResponse = await shopApi.get('/products', { params: { page: 1 } });
    const secondResponse = await shopApi.get('/products', { params: { page: 2 } });
    expect(firstResponse.status()).toBe(200);
    expect(secondResponse.status()).toBe(200);
    const firstPage = await firstResponse.json();
    const secondPage = await secondResponse.json();
    expectValidSchema(secondPage, productPageSchema, 'second product page');
    expect(secondPage.current_page).toBe(2);
    const firstPageIds = new Set(firstPage.data.map((product: { id: string | number }) => String(product.id)));
    expect(secondPage.data.every((product: { id: string | number }) => !firstPageIds.has(String(product.id)))).toBe(
      true,
    );
  });

});
}

{
  const test = apiTest;
  const expect = apiExpect;
  const commentSchema = commentSchemaValue;
  const expectValidSchema = expectValidSchemaValue;
  const postSchema = postSchemaValue;
  const userSchema = userSchemaValue;

/**
 * CRUD, contract (JSON schema) and negative tests against a JSONPlaceholder-compatible API.
 * Note: JSONPlaceholder *fakes* writes - it returns realistic responses but does not persist
 * them, so write tests assert on the response contract rather than on a follow-up GET.
 */
test.describe('Posts API - CRUD and contract', () => {
  test('API-CRUD-01 GET /posts returns the full list of posts @smoke', async ({ jsonApi }) => {
    const res = await jsonApi.get('/posts');
    expect(res.status()).toBe(200);
    const posts = await res.json();
    expect(Array.isArray(posts)).toBe(true);
    expect(posts).toHaveLength(100);
    expectValidSchema(posts[0], postSchema, 'first post');
  });

  test('API-CRUD-14 every post in the list matches the response schema @regression', async ({ jsonApi }) => {
    const res = await jsonApi.get('/posts');
    expect(res.status()).toBe(200);
    const posts: unknown[] = await res.json();
    expect(posts).toHaveLength(100);
    posts.forEach((post, index) => expectValidSchema(post, postSchema, `post ${index + 1}`));
  });

  test('API-CRUD-02 GET /posts/1 returns the requested post @smoke', async ({ jsonApi }) => {
    const res = await jsonApi.get('/posts/1');
    expect(res.status()).toBe(200);
    const post = await res.json();
    expectValidSchema(post, postSchema, 'post 1');
    expect(post.id).toBe(1);
  });

  test('API-CRUD-03 GET /posts?userId=1 filters posts by author @regression', async ({ jsonApi }) => {
    const res = await jsonApi.get('/posts', { params: { userId: 1 } });
    expect(res.status()).toBe(200);
    const posts: Array<{ userId: number }> = await res.json();
    expect(posts.length).toBeGreaterThan(0);
    expect(posts.every((p) => p.userId === 1)).toBe(true);
  });

  test('API-CRUD-04 POST /posts creates a resource and returns 201 with an id @smoke', async ({ jsonApi }) => {
    const payload = { title: 'QA automation post', body: 'created by Playwright', userId: 1 };
    const res = await jsonApi.post('/posts', { data: payload });
    expect(res.status()).toBe(201);
    const created = await res.json();
    expect(created).toMatchObject(payload);
    expect(created.id).toBeGreaterThan(0);
  });

  test('API-CRUD-05 PUT /posts/1 replaces the resource @regression', async ({ jsonApi }) => {
    const payload = { id: 1, title: 'replaced title', body: 'replaced body', userId: 1 };
    const res = await jsonApi.put('/posts/1', { data: payload });
    expect(res.status()).toBe(200);
    expect(await res.json()).toMatchObject(payload);
  });

  test('API-CRUD-06 PATCH /posts/1 updates only the supplied field @regression', async ({ jsonApi }) => {
    const res = await jsonApi.patch('/posts/1', { data: { title: 'patched title' } });
    expect(res.status()).toBe(200);
    const patched = await res.json();
    expect(patched.title).toBe('patched title');
    expect(patched.id).toBe(1);
    expect(patched.userId).toBeDefined(); // untouched fields are preserved
  });

  test('API-CRUD-07 DELETE /posts/1 succeeds @regression', async ({ jsonApi }) => {
    const res = await jsonApi.delete('/posts/1');
    expect(res.status()).toBe(200);
  });

  test('API-CRUD-08 GET /posts/1/comments returns comments matching the schema @regression', async ({ jsonApi }) => {
    const res = await jsonApi.get('/posts/1/comments');
    expect(res.status()).toBe(200);
    const comments: Array<{ postId: number }> = await res.json();
    expect(comments.length).toBeGreaterThan(0);
    for (const comment of comments) {
      expectValidSchema(comment, commentSchema, 'comment');
      expect(comment.postId).toBe(1);
    }
  });

  // Data-driven contract tests: API-CRUD-09 .. API-CRUD-13
  [1, 2, 3, 4, 5].forEach((userId, index) => {
    const id = `API-CRUD-${String(index + 9).padStart(2, '0')}`;
    test(`${id} GET /users/${userId} matches the user schema @regression`, async ({ jsonApi }) => {
      const res = await jsonApi.get(`/users/${userId}`);
      expect(res.status()).toBe(200);
      const user = await res.json();
      expectValidSchema(user, userSchema, `user ${userId}`);
      expect(user.id).toBe(userId);
    });
  });

  test('API-HDR-01 responses are served as JSON @regression', async ({ jsonApi }) => {
    const res = await jsonApi.get('/posts/1');
    expect(res.headers()['content-type']).toContain('application/json');
  });

  test('API-PERF-01 list endpoint responds within the 5s budget @regression', async ({ jsonApi }) => {
    const started = Date.now();
    const res = await jsonApi.get('/posts');
    const elapsed = Date.now() - started;
    expect(res.ok()).toBe(true);
    expect(elapsed, `took ${elapsed} ms`).toBeLessThan(5_000);
  });
});

test.describe('Posts API - negative tests', () => {
  test('API-NEG-01 GET a non-existent post returns 404 @smoke', async ({ jsonApi }) => {
    const res = await jsonApi.get('/posts/99999');
    expect(res.status()).toBe(404);
  });

  test('API-NEG-02 GET an unknown resource path returns 404 @regression', async ({ jsonApi }) => {
    const res = await jsonApi.get('/this-resource-does-not-exist');
    expect(res.status()).toBe(404);
  });

  test('API-NEG-03 GET a post with a non-numeric id returns 404 @regression', async ({ jsonApi }) => {
    const res = await jsonApi.get('/posts/abc');
    expect(res.status()).toBe(404);
  });
});
}
