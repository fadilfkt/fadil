# Sample Bug Reports

> These are **sample reports** that show how I document defects. BUG-001 to BUG-004 describe intentional,
> publicly known defects in SauceDemo's demo users. BUG-005 shows the type of finding checked by `SEC-CKE-01`.
> They are not original discoveries.

Environment for all reports: Windows/macOS/Linux, Chrome (latest), https://www.saucedemo.com

---

## BUG-001 - Every product shows the same image for `problem_user`

| Field | Value |
|---|---|
| **Severity / Priority** | Medium / P3 |
| **Component** | Inventory |
| **Status** | Sample |
| **Related test** | No automated case yet (candidate: extend `UI-INV-01` for this user) |

**Preconditions:** none.

**Steps to reproduce**
1. Open https://www.saucedemo.com
2. Log in as `problem_user` / `secret_sauce`
3. Look at the images of all six products

**Expected:** each product shows its own image (alt text matches the product name).
**Actual:** all products display the same placeholder image.
**Impact:** shoppers cannot visually distinguish products.

---

## BUG-002 - Sorting has no effect for `problem_user`

| Field | Value |
|---|---|
| **Severity / Priority** | High / P2 |
| **Component** | Inventory - sorting |
| **Status** | Sample |
| **Related test** | `UI-INV-02` to `UI-INV-05` pass for `standard_user`; the same data-driven loop can be run for `problem_user` |

**Steps to reproduce**
1. Log in as `problem_user` / `secret_sauce`
2. Select "Price (low to high)" in the sort dropdown

**Expected:** products re-order by ascending price ($7.99 first).
**Actual:** the list order is unchanged.
**Impact:** a core browsing feature silently fails.

---

## BUG-003 - Typing a last name overwrites the first name in checkout (`problem_user`)

| Field | Value |
|---|---|
| **Severity / Priority** | High / P1 |
| **Component** | Checkout - customer information |
| **Status** | Sample |
| **Related test** | `UI-CHK-03` to `UI-CHK-05` (validation); extend with a `problem_user` run |

**Steps to reproduce**
1. Log in as `problem_user`, add any item, open the cart, click Checkout
2. Enter "Asha" in First Name
3. Enter "Nair" in Last Name and observe both fields
4. Click Continue

**Expected:** First Name keeps "Asha"; Last Name shows "Nair"; checkout proceeds.
**Actual:** the characters typed in Last Name appear in First Name; Last Name stays empty and the form reports a missing last name.
**Impact:** checkout is blocked, which means lost orders.

---

## BUG-004 - Login takes noticeably longer for `performance_glitch_user`

| Field | Value |
|---|---|
| **Severity / Priority** | Medium / P3 |
| **Component** | Authentication - performance |
| **Status** | Sample |
| **Related test** | `UI-LOGIN-10` (uses `test.slow()` and a 20 s budget) |

**Steps to reproduce**
1. Log in as `performance_glitch_user` / `secret_sauce`
2. Time the interval between clicking Login and the product list appearing

**Expected:** login completes within about 2 seconds like other users.
**Actual:** several seconds of delay with no progress indicator.
**Impact:** users may double-click or abandon the login.

---

## BUG-005 - Session cookie is readable by JavaScript and not marked Secure/HttpOnly

| Field | Value |
|---|---|
| **Severity / Priority** | Medium / P2 |
| **Component** | Session management - cookies |
| **Status** | Sample |
| **Related tests** | `SEC-CKE-01` (flags), `SEC-CKE-02` (no secrets in storage), `SEC-SESS-01` |

**Steps to reproduce**
1. Log in as `standard_user`
2. Open DevTools > Application > Cookies > https://www.saucedemo.com
3. Inspect the Secure, HttpOnly and SameSite columns for each cookie
4. Or open the HTML report of `npm run test:security` and read the `security-finding` annotations

**Expected:** session cookies carry `Secure`, `HttpOnly` and `SameSite=Lax` (or `Strict`).
**Actual:** for example, `session-username` has HttpOnly = false and Secure = false.
**Impact:** if an XSS flaw existed, script could read the cookie, and without `Secure` it could be sent over plain HTTP.
**Recommendation:** set `Secure; HttpOnly; SameSite=Lax` on session cookies and keep identity server-side.
