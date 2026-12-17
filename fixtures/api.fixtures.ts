import { APIRequestContext, test as base, expect } from '@playwright/test';
import { ENV } from '../utils/env';
import { tokenSchema, expectValidSchema } from '../utils/schemas';

interface ApiFixtures {
  /** JSONPlaceholder-style REST API (CRUD, schema and negative tests). */
  jsonApi: APIRequestContext;
  /** Practice Software Testing API (authentication tests). */
  shopApi: APIRequestContext;
}

interface ApiWorkerFixtures {
  /** A valid bearer token, obtained once per worker to avoid hammering the login endpoint. */
  shopToken: string;
}

const DEFAULT_HEADERS = {
  Accept: 'application/json',
  // Some CDNs reject the default automation user agent
  'User-Agent': 'Mozilla/5.0 (compatible; QA-Automation-Framework/1.0)',
};

export const test = base.extend<ApiFixtures, ApiWorkerFixtures>({
  jsonApi: async ({ playwright }, use) => {
    const ctx = await playwright.request.newContext({
      baseURL: ENV.jsonApiUrl,
      extraHTTPHeaders: DEFAULT_HEADERS,
    });
    await use(ctx);
    await ctx.dispose();
  },
  shopApi: async ({ playwright }, use) => {
    const ctx = await playwright.request.newContext({
      baseURL: ENV.shopApiUrl,
      extraHTTPHeaders: DEFAULT_HEADERS,
    });
    await use(ctx);
    await ctx.dispose();
  },
  shopToken: [
    async ({ playwright }, use) => {
      const ctx = await playwright.request.newContext({
        baseURL: ENV.shopApiUrl,
        extraHTTPHeaders: DEFAULT_HEADERS,
      });
      const res = await ctx.post('/users/login', { data: ENV.shopUser });
      expect(res.status(), 'login for token fixture').toBe(200);
      const body = await res.json();
      expectValidSchema(body, tokenSchema, 'login response');
      await use(body.access_token as string);
      await ctx.dispose();
    },
    { scope: 'worker' },
  ],
});

export { expect };
