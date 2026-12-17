import 'dotenv/config';

/**
 * Central, typed configuration. Every value can be overridden with an
 * environment variable (see .env.example) so the same suite runs locally,
 * in CI, or against the bundled offline mock server.
 */
const offline = process.env.OFFLINE === 'true';
const mockPort = Number(process.env.MOCK_PORT ?? 4010);
const mockUrl = `http://localhost:${mockPort}`;

const baseUrl = process.env.BASE_URL ?? (offline ? mockUrl : 'https://www.saucedemo.com');

export const ENV = {
  offline,
  mockPort,
  mockUrl,
  /** UI + security target */
  baseUrl,
  /** REST API used for CRUD / schema / negative tests (JSONPlaceholder-compatible) */
  jsonApiUrl: process.env.JSON_API_URL ?? (offline ? mockUrl : 'https://jsonplaceholder.typicode.com'),
  /** REST API used for authentication tests (Practice Software Testing API) */
  shopApiUrl:
    process.env.SHOP_API_URL ?? (offline ? mockUrl : 'https://api.practicesoftwaretesting.com'),
  shopUser: {
    email: process.env.SHOP_USER_EMAIL ?? 'customer@practicesoftwaretesting.com',
    password: process.env.SHOP_USER_PASSWORD ?? 'welcome01',
  },
  /** When true, security findings fail the test instead of being reported as annotations. */
  strictSecurity: process.env.STRICT_SECURITY === 'true',
  /** True when the UI/security target is a local HTTP server (TLS checks do not apply). */
  isLocalTarget: /^https?:\/\/(localhost|127\.0\.0\.1)/.test(baseUrl),
} as const;
