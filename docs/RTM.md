# Requirements Traceability Matrix (RTM)

Each requirement maps to the automated test cases that verify it. Every test case ID is part of the
Playwright test title, so `npx playwright test -g "UI-CHK-06"` runs exactly one case.

The same matrix, with live coverage formulas, is in `TEST_CASES.xlsx` (sheet **RTM**).

| Requirement ID | Requirement | # Tests | Test Case IDs |
|---|---|---:|---|
| REQ-AUTH-01 | Valid users can log in and reach the product catalogue | 4 | UI-LOGIN-01, UI-LOGIN-08, UI-LOGIN-09, UI-LOGIN-10 |
| REQ-AUTH-02 | Invalid or incomplete credentials are rejected with a clear message | 6 | UI-LOGIN-02, UI-LOGIN-03, UI-LOGIN-04, UI-LOGIN-05, UI-LOGIN-06, UI-LOGIN-12 |
| REQ-AUTH-03 | Locked-out users cannot log in | 1 | UI-LOGIN-07 |
| REQ-AUTH-04 | Users can log out and the session ends | 1 | UI-NAV-02 |
| REQ-AUTH-05 | Protected pages require authentication | 1 | UI-LOGIN-11 |
| REQ-INV-01 | Product catalogue displays all products with name, price and image | 1 | UI-INV-01 |
| REQ-INV-02 | Products can be sorted by name and price | 5 | UI-INV-02, UI-INV-03, UI-INV-04, UI-INV-05, UI-INV-09 |
| REQ-INV-03 | Product detail view is available | 2 | UI-INV-06, UI-INV-10 |
| REQ-CART-01 | Users can add and remove items; the cart badge reflects the count | 3 | UI-CART-03, UI-INV-07, UI-INV-08 |
| REQ-CART-02 | Cart displays and retains its contents correctly | 7 | UI-CART-01, UI-CART-02, UI-CART-04, UI-CART-05, UI-CART-06, UI-CART-07, UI-CART-08 |
| REQ-CHK-01 | Checkout validates required customer information | 4 | UI-CHK-03, UI-CHK-04, UI-CHK-05, UI-CHK-12 |
| REQ-CHK-02 | Order totals (subtotal, tax, total) are calculated correctly | 1 | UI-CHK-06 |
| REQ-CHK-03 | Users can complete a purchase | 5 | UI-CHK-01, UI-CHK-02, UI-CHK-09, UI-CHK-10, UI-CHK-11 |
| REQ-CHK-04 | Users can cancel checkout at each step | 2 | UI-CHK-07, UI-CHK-08 |
| REQ-NAV-01 | Menu and navigation work as expected | 5 | UI-NAV-01, UI-NAV-03, UI-NAV-04, UI-NAV-05, UI-NAV-06 |
| REQ-API-01 | REST resources support create, read, update and delete | 7 | API-CRUD-01, API-CRUD-02, API-CRUD-03, API-CRUD-04, API-CRUD-05, API-CRUD-06, API-CRUD-07 |
| REQ-API-02 | API responses conform to the documented JSON contract | 8 | API-CRUD-08, API-CRUD-09, API-CRUD-10, API-CRUD-11, API-CRUD-12, API-CRUD-13, API-HDR-01, API-CRUD-14 |
| REQ-API-03 | Invalid requests return proper 4xx errors (never 5xx) | 4 | API-NEG-01, API-NEG-02, API-NEG-03, API-PROD-03 |
| REQ-API-04 | API authentication issues, validates and enforces bearer tokens | 8 | API-AUTH-01, API-AUTH-02, API-AUTH-03, API-AUTH-04, API-AUTH-05, API-AUTH-06, API-AUTH-07, API-AUTH-08 |
| REQ-API-05 | API responds within the agreed performance budget | 1 | API-PERF-01 |
| REQ-API-06 | Catalogue and reference-data endpoints are available | 4 | API-PROD-01, API-PROD-02, API-PROD-04, API-PROD-05 |
| REQ-SEC-01 | Traffic is protected with HTTPS; HTTP is not served | 2 | SEC-TLS-01, SEC-TLS-02 |
| REQ-SEC-02 | HTTP hardening: security headers, CORS, no version disclosure, no TRACE echo | 6 | SEC-HDR-01, SEC-HDR-02, SEC-HDR-03, SEC-HDR-04, SEC-HDR-05, SEC-HDR-06 |
| REQ-SEC-03 | Input handling resists cross-site scripting (XSS) | 4 | SEC-XSS-01, SEC-XSS-02, SEC-XSS-03, SEC-XSS-04 |
| REQ-SEC-04 | Input handling resists SQL injection authentication bypass | 4 | SEC-SQLI-01, SEC-SQLI-02, SEC-SQLI-03, SEC-SQLI-04 |
| REQ-SEC-05 | Sessions are invalidated on logout | 2 | SEC-SESS-01, SEC-SESS-02 |
| REQ-SEC-06 | Cookies and client storage are protected and hold no secrets | 2 | SEC-CKE-01, SEC-CKE-02 |
| REQ-SEC-07 | Errors do not leak technical detail or reveal whether a user exists | 3 | SEC-ENUM-01, SEC-ERR-01, SEC-ERR-02 |
| REQ-SEC-08 | Access control: protected routes are unreachable without a session | 3 | SEC-SESS-03, SEC-SESS-04, SEC-SESS-05 |

**Totals:** 29 requirements, 106 automated test cases, 0 uncovered requirements.
