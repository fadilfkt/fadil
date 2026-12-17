# QA and Security Test Automation

[![QA Automation CI](https://github.com/fadilfkt/qa/actions/workflows/ci.yml/badge.svg)](https://github.com/fadilfkt/qa/actions/workflows/ci.yml)

A Playwright and TypeScript framework with **106 automated tests** for the UI, API and security of public demo applications.

| Area | Target | Tests |
|---|---|---:|
| UI | [SauceDemo](https://www.saucedemo.com) in Chromium, Firefox and WebKit | 48 |
| API | [JSONPlaceholder](https://jsonplaceholder.typicode.com) and [Practice Software Testing](https://api.practicesoftwaretesting.com) | 32 |
| Security | SauceDemo: headers, cookies, sessions, XSS and SQL injection input handling | 26 |

> The targets are public sites made for test practice. The security tests are non-destructive.

## Highlights

- **Page Object Model** and custom Playwright fixtures
- **Data-driven tests** using JSON files
- **API contract checks** using JSON Schema (Ajv)
- **Two security modes:** audit mode records missing headers and cookie flags; strict mode fails the test
- **Traceability:** each test ID links to a requirement in the [traceability matrix](docs/RTM.md)
- **Offline mode:** API and header tests can run against a local mock server

## Project structure

```
.github/workflows/   GitHub Actions
docs/                Requirements traceability matrix
fixtures/            Shared test setup
pages/               Page objects
test-data/           Users, products, checkout data and payloads
tests/               Test cases
tools/               Offline mock server
utils/               Settings, schemas and security helpers
```

## Setup

Requires Node.js 18 or later.

```bash
git clone https://github.com/fadilfkt/qa.git
cd qa
npm ci
npx playwright install
```

## Run the tests

| Command | What it runs |
|---|---|
| `npm run test:offline` | API and header tests, without internet |
| `npm run test:smoke` | Quick UI check in Chromium |
| `npm run test:ui` | UI tests in three browsers |
| `npm run test:api` | API tests |
| `npm run test:security` | Security tests in audit mode |
| `npm run test:security:strict` | Security tests in strict mode |
| `npm run report` | Opens the HTML report |

Every push runs the type check and the offline tests. The live tests are started by hand, because public demo sites can change or limit requests.

## Documentation

- [Test plan](TEST_PLAN.md)
- [Test cases](TEST_CASES.xlsx)
- [Requirements traceability matrix](docs/RTM.md)
- [Sample bug reports](BUG_REPORTS.md)

## Author

Fadil KT

## License

[MIT](LICENSE)
