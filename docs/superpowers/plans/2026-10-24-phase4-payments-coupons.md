# Phase 4 — PayU hosted page, live-ready PayU, storefront coupons — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Customers pay on PayU's own hosted page (no card data on our site), the code can run PayU live once the owner sets live keys, and selected platform coupons are shown on the storefront.

**Architecture:** Backend picks PayU URLs and the payment `environment` from `PAYU_MODE` (`test` → sandbox, `live` → live) in one place; the storefront accepts whichever mode the server reports and posts only the signed fields to PayU. Coupons get a `show_on_storefront` flag (default off) exposed through a small public endpoint.

**Tech Stack:** Django 6.1 + DRF (`D:/D2C Marketplace/Backend/core`, branch `staging`), Next.js 16 storefront (`Frontend`), Next.js Super-admin (`Super-admin`).

**Spec:** settlement decisions (memory: PayU marketplace split settlement; only `Payment.environment == "live"` credits sellers) and the storefront redesign spec `docs/superpowers/specs/2026-10-24-prigamart-redesign-design.md` (checkout step 3: "UPI, Card, Net banking (all through PayU's hosted page) or Cash on Delivery").

## Global Constraints

- Owner handles git: **edit files only — never commit, push or open PRs.**
- `PAYU_MODE` stays `test` by default. Going live is the owner's action on Render (set `PAYU_MODE=live` + live key/salt). Code must refuse live mode when key or salt is missing.
- PayU URLs: test `https://test.payu.in/_payment`, verify `https://test.payu.in/merchant/postservice.php?form=2`; live `https://secure.payu.in/_payment`, verify `https://info.payu.in/merchant/postservice.php?form=2`.
- `Payment.environment`: `"sandbox"` in test mode, `"live"` in live mode. Seller ledger already credits only `"live"`; do not change that.
- Never collect card number, CVV, expiry or bank selection on our pages.
- Storefront posts exactly these fields to PayU: `key, txnid, amount, productinfo, firstname, email, phone, surl, furl, hash`.
- Coupons are hidden from the storefront unless `show_on_storefront=True`; only active, in-date, platform-funded coupons are listed.

## Review Focus

1. Mode switched to live while an old **sandbox** payment is pending → verify must reject it as an environment mismatch, not mark it paid (Task 1 test).
2. `PAYU_MODE=live` with empty salt → checkout returns 503 "Payments are not configured yet.", never signs with an empty salt (Task 1 test).
3. Unknown `PAYU_MODE` value (e.g. `"production"`) → treated as not configured (503), not as test (Task 1 test).
4. Server reports a mode/action pair that doesn't match (e.g. mode `live` with the test URL) → storefront refuses to post (Task 2 test).
5. Expired or seller-funded coupon with the flag on → not listed (Task 3 test).

---

### Task 1: Backend — PayU mode in one place

**Files:**
- Modify: `orders/gateways/payu.py`, `orders/payu_service.py`, `orders/payu_views.py`, `core/settings.py` (comment only)
- Test: `orders/test_payu.py`

**Interfaces:**
- Produces: `payu_urls(mode: str) -> tuple[str, str] | None` (payment URL, verify URL; `None` for unknown mode) and `payu_environment(mode: str) -> str` (`"sandbox"`/`"live"`) in `orders/gateways/payu.py`. API responses keep their shape; `mode` becomes `settings.PAYU_MODE` (`"test"` or `"live"`), `payment.action` the matching payment URL.

- [ ] **Step 1: Write failing tests** in `orders/test_payu.py` (use `override_settings` like the existing tests):
  - live mode with key+salt → checkout response `payment.action == 'https://secure.payu.in/_payment'`, `payment.mode == 'live'`, created `Payment.environment == 'live'`.
  - live mode, empty salt → checkout 503 with "Payments are not configured yet."
  - `PAYU_MODE='production'` → checkout 503; config view `configured` is `False`.
  - pending `sandbox` payment, then mode `live` → verify raises/returns the environment-mismatch error and payment stays pending.
  - config view returns `mode == settings.PAYU_MODE`.
- [ ] **Step 2:** Run `venv/Scripts/python.exe manage.py test orders.test_payu` — new tests FAIL.
- [ ] **Step 3:** Implement: gateway takes URLs from `payu_urls(settings.PAYU_MODE)` (503 "Live payments are not enabled for this checkout." only when mode unknown); payment created with `environment=payu_environment(settings.PAYU_MODE)`; verify compares `payment.environment` with the current mode's environment; views report the real mode and `configured = bool(payu_urls(mode) and key and salt)`. Update the settings comment: test by default; live requires PayU live credentials and the PayU hosted page (no card data on our site).
- [ ] **Step 4:** Run `venv/Scripts/python.exe manage.py test` — all pass.

### Task 2: Storefront — PayU hosted page

**Files:**
- Modify: `lib/payu-payment.mjs`, `components/checkout-payment.jsx`, `components/checkout.jsx` (only text that says "test"), `tests/payu.test.mjs`

**Interfaces:**
- Produces: `PAYU_ACTIONS = { test: 'https://test.payu.in/_payment', live: 'https://secure.payu.in/_payment' }`; `createPayUOrder`, `verifyPayUOrder`, `checkedPayUFields` accept mode `test` or `live` when `payment.action === PAYU_ACTIONS[mode]`, reject anything else.

- [ ] **Step 1: Write failing tests** in `tests/payu.test.mjs`: live mode + live URL accepted; live mode + test URL rejected; unknown mode rejected; `checkedPayUFields` output keys are exactly the ten allowed fields; `verifyPayUOrder` accepts `mode: 'live'`.
- [ ] **Step 2:** `npm test` — FAIL. Implement in `lib/payu-payment.mjs`. `npm test` — PASS.
- [ ] **Step 3:** `checkout-payment.jsx`: remove the card and net-banking fields, `pg` and `bankcode` inputs; the form posts only the hidden signed fields to `order.payment.action` with one orange button "Pay ₹X securely on PayU" and the line "You'll choose UPI, card or net banking on PayU's secure page." Keep the "I've paid — check status" verify path and the `pageshow` busy reset. In test mode only, show a small notice "Test mode — no real money is charged."
- [ ] **Step 4:** `npm test` + `npm run build` pass. Manual (local backend, test keys): checkout → PayU test page opens with its own method choice → return verifies.

### Task 3: Storefront coupons

**Files:**
- Backend: Modify `orders/models.py` (`Coupon.show_on_storefront = BooleanField(default=False)`), new migration, `operations/serializers.py` (`CouponWrite.fields` += `show_on_storefront`), `orders/views.py` + `orders/urls.py` (new `PublicCouponListView` at `orders/coupons/public/`), tests in `orders/tests` (follow existing test module layout).
- Super-admin: Modify `lib/resources.mjs` (coupons `fields` += checkbox `show_on_storefront`, owner-only like `funded_by`; column added).
- Storefront: Create `lib/offers.mjs` + `tests/offers.test.mjs`; Modify the product page offers block and cart coupon box to list them.

**Interfaces:**
- Produces: `GET /api/orders/coupons/public/` (AllowAny, cached 5 min) → `[{ code, percent, minimum_subtotal, expires_at }]`, active + `starts_at <= now < expires_at` + `funded_by='platform'` + `show_on_storefront=True`, ordered by `-percent`, max 10. Storefront `offerText(coupon): string` → e.g. `'Extra 15% off with FIRST15'`, plus `' on orders above ₹499'` when `minimum_subtotal > 0`.

- [ ] **Step 1: Write failing backend tests:** listed coupon appears; flag off, expired, not started, inactive, seller-funded each excluded; response has only the four fields.
- [ ] **Step 2:** Run tests — FAIL. Implement model field + migration (`makemigrations orders`), serializer, view, URL. Run `manage.py test` — PASS.
- [ ] **Step 3: Write failing storefront test** for `offerText` (with and without minimum). Implement `lib/offers.mjs`. `npm test` — PASS.
- [ ] **Step 4:** Product page "Available offers" and cart coupon box list public coupons (tap a cart offer → fills the coupon field). Hide the block when the list is empty or the request fails. Replace the redesign's hard-coded FIRST15 offer text with this data (ticker text may stay static).
- [ ] **Step 5:** Super-admin coupons form shows "Show on storefront" checkbox; `npm test` in `Super-admin` passes.
- [ ] **Step 6:** `npm run build` passes in `Frontend` and `Super-admin`.

## Owner steps after this phase (not code)

1. Deploy backend first (migration), then storefront and Super-admin.
2. In Super-admin, tick "Show on storefront" on the platform coupons customers should see.
3. When PayU live credentials arrive: on Render set `PAYU_MODE=live`, `PAYU_MERCHANT_KEY`, `PAYU_MERCHANT_SALT`, keep `PAYU_CALLBACK_URL`; place one small real order and refund it.

### Task 4: Signed-in cart shows images, MRP and seller (added from redesign Task 7)

**Files:**
- Backend: Modify the cart read serializer used by `GET /api/cart/` (find it from `cart/urls.py` → `GetCartView`), tests next to existing cart tests.
- Storefront: Modify `components/cart.jsx` (server-cart line mapping) to use the new fields; Save for later for signed-in lines.

**Interfaces:**
- Produces: each cart item additionally returns read-only `product_id`, `product_slug`, `image` (first image URL of the variant or product, absolute like other product image URLs, or `""`), `original_price` (variant MRP or null), `seller_store_name` (or ""), `stock`. Existing fields unchanged.

- [ ] **Step 1: Write failing backend test:** GET /api/cart/ for a customer with one item returns the new fields with correct values; a variant without images returns `image: ""`.
- [ ] **Step 2:** Run tests — FAIL. Implement with `select_related`/`prefetch_related` (no N+1). Run `manage.py test` — PASS.
- [ ] **Step 3:** Storefront signed-in cart lines show image, MRP/discount, "Sold by", and Save for later (wishlist uses `product_id`). `npm test` + `npm run build` pass.
