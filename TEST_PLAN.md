# Test Plan - QA + Security Test Automation Framework

| | |
|---|---|
| **Document version** | 1.0 |
| **Author** | Fadil KT |
| **Applications under test** | SauceDemo (UI + security), JSONPlaceholder and Practice Software Testing API (REST) |
| **Test types** | Functional UI, cross-browser, API contract, negative, security (non-destructive), smoke, regression |

## 1. Objective

Provide fast, repeatable, automated evidence that the critical user journeys (authentication, browsing, cart,
checkout), the REST contracts, and a baseline of web-security controls behave correctly, and that regressions are
detected early.

## 2. Scope

**In scope**

| Area | Coverage |
|---|---|
| Authentication | valid / invalid / locked-out login, logout, protected routes |
| Catalogue and cart | listing, sorting, product detail, add/remove, persistence |
| Checkout | validation, totals, cancel paths, end-to-end purchase |
| REST API | CRUD, JSON-schema contracts, negative cases, bearer-token auth, performance budget |
| Security | HTTPS, security headers, CORS, TRACE, XSS, SQLi, session invalidation, access control, cookie flags, error leakage, user enumeration |
| Cross-browser | Chromium, Firefox, WebKit for the UI suite |

**Out of scope**

- Load/stress testing and denial-of-service
- Active exploitation, brute-forcing, fuzzing at scale, or any test of systems other than the named demo targets
- Visual-regression pixel comparison, accessibility audit, mobile-native testing
- The special demo users with seeded defects (`problem_user`, `error_user`, `visual_user`) - see BUG_REPORTS.md

## 3. Test strategy

1. **Test pyramid.** Business flows at UI level, logic and contracts at API level, controls at security level.
2. **Automation first.** All 106 cases are automated in Playwright + TypeScript; there is no separate manual pass.
3. **Page Object Model + fixtures** isolate selectors from test intent; specs read as business steps.
4. **Data-driven design.** Inputs and expected messages live in `test-data/*.json`; one loop generates one test per row.
5. **Risk-based prioritisation.** `@smoke` (High) guards login, cart, checkout and auth; `@regression` (Medium) covers the rest.
6. **Security "audit vs strict".** Behavioural security checks always assert; hardening gaps are findings (audit) or failures (strict).
7. **Stability.** `data-test` selectors, web-first assertions, no fixed waits, 1 local / 2 CI retries, trace + screenshot + video on failure.
8. **Traceability.** Test IDs appear in titles, `TEST_CASES.xlsx` and `docs/RTM.md`; coverage is calculated by formula.

## 4. Test environment

| Item | Detail |
|---|---|
| Runtime | Node.js 22, Playwright 1.49+, TypeScript 5 |
| Browsers | Chromium, Firefox, WebKit (Playwright builds) |
| CI | GitHub Actions: type check and offline tests on every push; live suites started by hand |
| Offline | `OFFLINE=true` uses `tools/mock-server.mjs` for API and header tests |
| Test data | Public demo accounts (`standard_user`, `locked_out_user`, `performance_glitch_user`); synthetic customer data |

## 5. Entry criteria

- Target sites reachable; `npm ci` and `npx playwright install` complete
- `npm run typecheck` passes
- Test data files present and valid JSON
- No open blocking defect in the framework itself

## 6. Exit criteria

- 100% of `@smoke` tests pass on Chromium, Firefox and WebKit
- At least 95% of all automated tests pass; every failure is triaged (product defect, environment, or script defect)
- No unresolved High-severity product defect
- Requirement coverage 100% (RTM shows no GAP)
- Security findings reviewed and recorded; none rated High unaccepted
- Reports archived as CI artifacts

## 7. Risks and mitigations

| # | Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|---|
| R1 | Public demo sites change markup, behaviour or go offline | Medium | High | `data-test` selectors, single locator definition per page object, live runs started by hand |
| R2 | Public API rate limiting or CDN blocking CI IPs | Medium | Medium | Serial auth tests, worker-scoped token, browser-like User-Agent, retries |
| R3 | Flaky tests from timing | Low | Medium | Web-first assertions, no sleeps, retries, trace on first retry |
| R4 | JSONPlaceholder fakes writes | High | Low | Assert response contract only; documented assumption |
| R5 | Hardening checks fail on a demo site that is not meant to be hardened | High | Low | Audit mode by default; strict mode is optional |
| R6 | Security tests perceived as attacks | Low | High | Only the named demo targets, passive checks, small fixed payload list, no brute force |
| R7 | WebKit differences on Linux CI | Low | Medium | `--with-deps`, per-browser report artifacts |

## 8. Defect management

| Severity | Definition |
|---|---|
| Critical | Security breach, data loss, or complete loss of a core journey with no workaround |
| High | Core journey impaired or a significant security weakness |
| Medium | Feature misbehaves with a workaround, or hardening gap |
| Low | Cosmetic or minor inconvenience |

Each defect records: ID, title, severity/priority, environment, steps, expected vs actual, evidence, linked test case.
See `BUG_REPORTS.md` for the template in use.

## 9. Deliverables

Automation source, `TEST_CASES.xlsx` (cases, RTM, summary), `docs/RTM.md`, this plan, `BUG_REPORTS.md`,
HTML + JUnit reports per CI job.
