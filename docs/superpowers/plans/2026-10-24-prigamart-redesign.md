# Prigamart Storefront Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give the storefront the approved Prigamart look (navbar, hero, product page, listing pages, cart/checkout, endless feed) and replace the launch-blocking template content.

**Architecture:** Keep every existing data flow (API calls, auth, checkout, PayU/COD) and restyle around it. New look lives in one new stylesheet `app/prigamart.css` loaded last, so the 3,400-line template CSS is not rewritten. New logic goes into small pure modules in `lib/` with `node:test` tests; React components stay thin.

**Tech Stack:** Next.js 16.4 (App Router), React 19, plain CSS, `node --test`. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-10-24-prigamart-redesign-design.md`

## Global Constraints

- Owner handles git: **edit files only — never `git commit`, `git push` or open PRs.** Each task ends with a check, not a commit.
- Next.js 16 differs from older versions: before writing metadata, `robots`, `sitemap`, fonts or Open Graph code, read the matching guide in `node_modules/next/dist/docs/` (per `AGENTS.md`).
- Brand name is **Prigamart** in all visible copy. Do not rename internal identifiers (`localStorage` keys, cookies, package name) — that would log users out or lose data.
- Colours (CSS variables in `app/prigamart.css`): `--pg-blue:#1565e0; --pg-blue-2:#3d86ff; --pg-blue-soft:#eaf2ff; --pg-blue-soft-2:#f4f8ff; --pg-orange:#ff8f00; --pg-orange-2:#ffb300; --pg-orange-soft:#fff4e3; --pg-navy:#0b1d4a; --pg-badge:#ff6d00`. Orange is the main CTA colour (Buy now, Place order, Pay).
- Font: Poppins via `next/font/google`. Radii 14–22 px, soft shadows.
- Dark mode (`html[data-theme='dark']`) must stay readable: every new colour token gets a dark value.
- All animation off under `@media (prefers-reduced-motion: reduce)`.
- Visual reference: approved previews in `.superpowers/brainstorm/14432-1792767260/content/` — `prigamart-home-v4b.html`, `prigamart-product-v5d.html`, `prigamart-listing-v6.html`, `prigamart-cart-v7.html`. Match the look; do not copy their code (they are throwaway).
- Backend supports only: sorts `price_asc`, `price_desc`, `newest`, `oldest`, `name_asc`, `name_desc`; filters `category`, `category_ids`, `seller`, `min_price`, `max_price`, `size`, `color`, `in_stock`, `min_rating`; DRF page-number paging (`next` URL). Do not add UI for discount / popularity / fabric / occasion / COD-only filters.
- Delivery is always shown **FREE** (shipping is already inside the price). Never add a COD or delivery fee line.
- Undecided legal details are visible placeholders, exactly: `[Legal entity name]`, `[Registered address]`, `[Support email]`, `[Support phone]`, `[Grievance officer name and contact]`, `[GSTIN]`.

## Review Focus

1. **Guest adds to cart, then signs in** — items must move into the account cart once, not be lost or doubled (Task 6 test `mergeGuestCart is idempotent`).
2. **Endless feed when the API fails or has one page** — must show "Try again" / "You've seen it all", never spin forever or fetch page 2 twice (Task 3 tests).
3. **Filters in the URL** — Back button and shared links restore the same filters; removing a chip removes only that value (Task 4 tests).
4. **Product with "no returns"** — page must say "No returns" instead of a return window (Task 5 test).
5. **Product/category without image** — share tags fall back to the default Prigamart image, not a broken URL (Task 8 test).

---

### Task 1: Theme, font, header, ticker, footer, phone tab bar

**Files:**
- Create: `app/prigamart.css`, `components/offer-ticker.jsx`, `components/tab-bar.jsx`
- Modify: `app/layout.jsx` (import CSS last, Poppins, footer markup, ticker + tab bar), `components/header.jsx` (three rows)

**Interfaces:**
- Produces: CSS tokens above; classes `.pg-card`, `.pg-btn-primary` (orange gradient), `.pg-btn-outline` (blue), `.pg-skeleton` (shimmer), `.pg-chip` used by later tasks. `export const offers: string[]` in `components/offer-ticker.jsx`.

- [ ] **Step 1:** In `app/prigamart.css` define tokens (light + dark), map existing `--color-primary` and `--store-accent` to `--pg-blue`, and the shared classes listed above. Import it after `storefront.css` in `app/layout.jsx`. Load Poppins with `next/font/google` and apply to `body`.
- [ ] **Step 2:** Rebuild `components/header.jsx` as three rows, keeping `SearchSuggestions`, `CategoryNavbar`, `ProfileMenu`, `ThemeToggle` and the cart count from `useStore()`:
  - Row 1 (dark navy, 34 px): "🚚 Free delivery · 💵 Cash on Delivery" left; "Sell on Prigamart" (`SELLER_APP_URL + '/signup'`), "Track order" (`/my-order-history/`), "Help" (`/help-center/`) right.
  - Row 2: text logo `Priga` (blue) + `mart` (orange) linking `/`, search with "All ▾" category select, Login/Account, Wishlist, Cart with count badge.
  - Row 3: "☰ All categories" (blue pill) + `CategoryNavbar` links, orange underline on hover/active.
  - Phone (<768 px): rows 1 and 3 hidden; logo + icons on one line, full-width search under it.
- [ ] **Step 3:** `components/offer-ticker.jsx`: `offers = ['🚚 Free delivery on every order', '💵 Cash on Delivery available', '🎁 Extra 15% off your first order with FIRST15', '↩ Easy returns on eligible items']`, rendered twice in a CSS marquee (40 s loop, pauses on hover). Render it under the header in `layout.jsx`.
- [ ] **Step 4:** `components/tab-bar.jsx`: fixed bottom bar shown only under 768 px — Home `/`, Categories `/home/categories`, Wishlist `/wishlist/`, Account `/account-info/`, Cart `/cart/` (with count). Hidden on `/cart/` and checkout paths (they have their own bottom bar). Add `padding-bottom` to `body` on phone so content isn't covered.
- [ ] **Step 5:** Restyle footer in `layout.jsx` (navy background, four columns, Prigamart wordmark, existing links unchanged).
- [ ] **Step 6:** Run `npm test` (expect all pass) and `npm run dev`; check home at 1280 px and 375 px in light and dark mode: three header rows / phone layout, ticker scrolls, tab bar only on phone.

### Task 2: Product card + discount helper

**Files:**
- Create: `lib/pricing.mjs`, `tests/pricing.test.mjs`
- Modify: `components/catalog.jsx` (`ProductCard` only), `app/prigamart.css`

**Interfaces:**
- Produces: `discountPercent(price: number|string, mrp: number|string): number` (whole %, 0 when mrp ≤ price or either missing); `ProductCard({ product })` unchanged signature.

- [ ] **Step 1: Write the failing test** `tests/pricing.test.mjs`:
```js
test('discountPercent', () => {
  assert.equal(discountPercent(592, 1024), 42);
  assert.equal(discountPercent('571.00', '1024.00'), 44);
  assert.equal(discountPercent(500, 500), 0);
  assert.equal(discountPercent(600, 500), 0);
  assert.equal(discountPercent(500, null), 0);
});
```
- [ ] **Step 2:** Run `npm test` — expect FAIL (module missing).
- [ ] **Step 3:** Implement `discountPercent` in `lib/pricing.mjs`; use it in `ProductCard` instead of the inline `Math.round`.
- [ ] **Step 4:** Restyle `ProductCard` to the preview card: rounded card, image hover zoom, orange "−42%" badge top-left, heart top-right (existing `toggleWish`), name (2 lines), price + struck MRP, rating pill, "Add to cart" row linking to the product. Keep existing markup semantics (`article`, links, `aria-pressed`).
- [ ] **Step 5:** `npm test` passes; card looks right on `/shop/` at desktop and phone width.

### Task 3: Endless product feed

**Files:**
- Create: `lib/feed.mjs`, `tests/feed.test.mjs`, `components/product-feed.jsx`

**Interfaces:**
- Produces: `nextPageNumber(data): number|null` — reads DRF `data.next` URL's `page` param, `null` when no `next`; `mergeProducts(current: object[], incoming: object[]): object[]` — appends, skipping ids already present. `ProductFeed({ params: URLSearchParams|string, title?: string, pageSize?: number = 24 })` — client component.

- [ ] **Step 1: Write the failing tests** `tests/feed.test.mjs`:
```js
test('nextPageNumber', () => {
  assert.equal(nextPageNumber({ next: 'https://api.x/api/products/?page=3&page_size=24' }), 3);
  assert.equal(nextPageNumber({ next: null, results: [] }), null);
  assert.equal(nextPageNumber([]), null); // unpaginated list
});
test('mergeProducts skips duplicates', () => {
  assert.deepEqual(mergeProducts([{ id: 1 }, { id: 2 }], [{ id: 2 }, { id: 3 }]).map((p) => p.id), [1, 2, 3]);
});
```
- [ ] **Step 2:** `npm test` — FAIL. Implement `lib/feed.mjs`. `npm test` — PASS.
- [ ] **Step 3:** `components/product-feed.jsx`: fetches `'/products/?' + params` with `page` and `page_size` set (use `request(..., { public: true })`), renders `ProductCard`s in a 4-col (desktop) / 2-col (phone) grid. A sentinel `div` watched by `IntersectionObserver` (`rootMargin: '600px'`) loads the next page; a `loading` ref prevents double fetches. States:
  - loading → 8 `.pg-skeleton` cards;
  - error → message "Couldn't load more products." + "Try again" button (retries the same page);
  - `nextPageNumber` null → "You've seen it all" line;
  - always a visible "Load more" button while more pages exist (keyboard / screen-reader path).
  Reset to page 1 whenever `params` string changes; abort in-flight requests on change/unmount.
- [ ] **Step 4:** Manual check: on a page using the feed (Task 4/5/7 wire it in; temporarily mount on `/shop/` to test), scroll loads more; with backend stopped, "Try again" appears; with few products, end line appears.

### Task 4: Listing pages (All products + category)

**Files:**
- Create: `lib/listing-query.mjs`, `tests/listing-query.test.mjs`, `components/listing-filters.jsx`
- Modify: `components/catalog.jsx` (`Catalog` layout; non-home mode only), `components/category-filter.jsx` (styling only), `app/prigamart.css`

**Interfaces:**
- Consumes: `ProductFeed` (Task 3), `CategoryFilter` (existing tree with tick boxes and search).
- Produces: `SORTS = [{ value: 'newest', label: 'Newest first' }, { value: 'price_asc', label: 'Price — low to high' }, { value: 'price_desc', label: 'Price — high to low' }]` (default `newest` — backend has no relevance ranking, so no "Relevance" tab); `appliedFilters(query: URLSearchParams, categoryName: (id) => string): { key, value, label }[]`; `removeFilter(query, key, value): URLSearchParams` (also resets `page`).

- [ ] **Step 1: Write the failing tests** `tests/listing-query.test.mjs`:
```js
const names = (id) => ({ 7: 'Cotton Sarees', 9: 'Footwear' })[id];
test('appliedFilters labels', () => {
  const q = new URLSearchParams('category_ids=7,9&max_price=999&min_rating=4&color=Red&in_stock=true&sort=price_asc');
  assert.deepEqual(appliedFilters(q, names).map((f) => f.label),
    ['Cotton Sarees', 'Footwear', 'Under ₹999', '4★ & above', 'Red', 'In stock']);
});
test('removeFilter removes one category only', () => {
  const q = removeFilter(new URLSearchParams('category_ids=7,9&page=3'), 'category_ids', '7');
  assert.equal(q.get('category_ids'), '9');
  assert.equal(q.has('page'), false);
});
test('removeFilter drops empty category list', () => {
  assert.equal(removeFilter(new URLSearchParams('category_ids=7'), 'category_ids', '7').has('category_ids'), false);
});
```
  Price labels: only `max_price` → `Under ₹X`; only `min_price` → `₹X and above`; both → `₹X – ₹Y`.
- [ ] **Step 2:** `npm test` — FAIL. Implement `lib/listing-query.mjs`. `npm test` — PASS.
- [ ] **Step 3:** `components/listing-filters.jsx` `ListingFilters({ query, categories, onChange(nextQuery) })`: sections Category (`CategoryFilter`), Price (range slider 0–2500 step 50 + chips "Under ₹499/₹999/₹1,499" → `max_price`), Customer rating (4★/3★ → `min_rating`), Colour (swatches → `color`), Size (`size`), In stock (`in_stock=true`). Collapsible section headers. Sticky (`top:12px`), own scroll on desktop.
- [ ] **Step 4:** In `Catalog` (non-home): breadcrumb ("Home › All products" on `/shop/`; full category path on `/category/<slug>/`), title + count (`data.count`), quick-pick chips (child categories of the route category, or top-level categories on `/shop/`), sort tabs (`SORTS`), applied-filter chips (`appliedFilters`, ✕ → `removeFilter`, "Clear all"), then `ProductFeed` with the current params. Replace `Pager` with the feed. All changes go through `router.replace(pathname + '?' + query)` so filters live in the URL. Category page keeps today's behaviour of pre-selecting its category.
- [ ] **Step 5:** Phone: sidebar hidden; sticky "⇅ Sort | ⚙ Filter (n)" bar; each opens a bottom sheet (`role="dialog"`, `aria-modal`, focus moves in, Esc and backdrop close it); filter sheet ends with "Show results".
- [ ] **Step 6:** `npm test` passes. Manual: `/shop/` and a `/category/<slug>/` at desktop/phone; tick two categories, set price, sort, remove one chip, press Back — URL and UI agree.

### Task 5: Product page

**Files:**
- Create: `lib/product-info.mjs`, `tests/product-info.test.mjs`
- Modify: `components/product.jsx` (layout/markup; keep `add`, `login`, variant and image logic), `app/prigamart.css`

**Interfaces:**
- Consumes: `discountPercent` (Task 2), `ProductFeed` (Task 3), existing `DeliveryCheck`.
- Produces: `returnText(product): string` from `product.return_policy` / `product.return_days`.

- [ ] **Step 1: Write the failing test** `tests/product-info.test.mjs`:
```js
test('returnText', () => {
  assert.equal(returnText({ return_policy: 'return_and_exchange', return_days: 7 }), '7-day return or exchange');
  assert.equal(returnText({ return_policy: 'no_return', return_days: null }), 'No returns');
  assert.equal(returnText({}), 'Easy returns');
});
```
  Check `Backend/core/products/serializers.py` (`return_policy` choices) for any other policy values and map each to a sentence; unknown → `'Easy returns'`.
- [ ] **Step 2:** `npm test` — FAIL. Implement. `npm test` — PASS.
- [ ] **Step 3:** Desktop two columns. Left column `position: sticky; top: 12px`: vertical thumbnails, main image (hover zoom, discount badge, wishlist, WhatsApp share link `https://wa.me/?text=` + encoded name + URL), then Add to cart (blue outline) + Buy now (orange) and three trust badges (100% original · `returnText(p)` · Safe checkout). Make sure no ancestor has `overflow: hidden` (use `overflow: clip` where clipping is needed) or sticky breaks.
- [ ] **Step 4:** Right column: seller + verified badge, title, rating, price box (price, MRP, `discountPercent`, "You save ₹X", "Inclusive of all taxes · Free delivery"), offers (FIRST15), colour swatches, size, quantity, stock warning, `DeliveryCheck`, perks (COD · `returnText(p)` · Secure payment), seller card. Below: tabs (Product details, Specifications, Reviews, Returns), Similar products (same category), then `ProductFeed` titled "More products for you".
- [ ] **Step 5:** Phone: one column, thumbnails under image, sticky bottom bar (price, Add to cart, Buy now) sitting directly above the tab bar (`bottom` = tab bar height).
- [ ] **Step 6:** `npm test` passes. Manual: scroll on desktop — image and buttons stay in view, no blank column; phone bar visible; a `no_return` product shows "No returns".

### Task 6: Guest cart (sign-in only at checkout)

**Files:**
- Create: `lib/guest-cart.mjs`, `tests/guest-cart.test.mjs`
- Modify: `components/store-provider.jsx` (expose guest cart; merge on sign-in), `components/product.jsx` (`add` uses guest cart when signed out), `components/cart.jsx` (render guest cart without `AuthGate`), header/tab-bar counts

**Interfaces:**
- Produces (all take a `storage` param defaulting to `localStorage`, key `marketplace_guest_cart`): `readGuestCart(storage?) : Item[]`; `addGuestItem(item: { variant_id, product_id, quantity, name, image, variant_label, price, mrp, seller, stock }, storage?) : Item[]` (adds quantity to an existing line, capped at `stock`); `setGuestQuantity(variant_id, quantity, storage?)`; `removeGuestItem(variant_id, storage?)`; `mergeGuestCart(post: (body) => Promise, storage?) : Promise<{ moved: number, failed: Item[] }>` — posts each line as `{ variant_id, quantity }`, removes each line right after its POST succeeds, keeps failed lines. Store context gains `guestCart`, `addToGuestCart`, `updateGuestCart`.

- [ ] **Step 1: Write the failing tests** `tests/guest-cart.test.mjs` (use an in-memory storage object):
  - `addGuestItem` twice for the same variant → one line, quantity summed, capped at `stock`.
  - corrupt JSON in storage → `readGuestCart` returns `[]`.
  - `mergeGuestCart is idempotent`: first call posts 2 lines and empties storage; a second call posts nothing.
  - `mergeGuestCart` with one failing POST → `failed` has that line and it stays in storage.
- [ ] **Step 2:** `npm test` — FAIL. Implement. `npm test` — PASS.
- [ ] **Step 3:** `store-provider.jsx`: when `session` becomes a customer session, call `mergeGuestCart((body) => request('/customer/cart/add/', { method: 'POST', body }))`, then `refreshCart()`; if `failed.length`, `notify('Some items could not be moved to your cart.', true)`. Cart count = server cart when signed in, guest cart otherwise.
- [ ] **Step 4:** `product.jsx` `add`: signed out → `addToGuestCart` with a snapshot of the chosen variant (no redirect to sign-in) and `notify('Added to your cart.')`; Buy now adds the item, then goes to `/checkout-delivery-step-one/`. Signed in → unchanged.
- [ ] **Step 5:** `cart.jsx`: remove `AuthGate`; signed out renders the guest lines (same item UI as Task 7) and "Place order" goes to checkout. Note under the summary: "Prices are confirmed at checkout."
- [ ] **Step 6:** `npm test` passes. Manual: signed out, add two items, open cart, sign in at checkout → cart shows both once; sign out/in again → no duplicates.

### Task 7: Cart, checkout, order placed

**Files:**
- Modify: `components/cart.jsx`, `components/checkout.jsx` (`Checkout`, `ThankYou` layout), `components/checkout-summary.jsx`, `components/checkout-payment.jsx` (layout only), `components/auth.jsx` (prefill email from `?email=`), `app/prigamart.css`

**Interfaces:**
- Consumes: guest cart (Task 6), `discountPercent` (Task 2), existing coupon preview, `createCODOrder`, `createPayUOrder`, `AddressFields`, `GoogleSignIn`.

- [ ] **Step 1:** Steps bar component inside `checkout.jsx`/`cart.jsx`: Cart → Address → Payment, current step blue, done steps green ✓.
- [ ] **Step 2:** Cart: "Deliver to" pincode row, items (image, name, variant, "Sold by", price/MRP/`discountPercent`, qty −/+, Save for later → wishlist + remove, Remove, delivery date if the API gives one), coupon box (existing preview call), sticky "Price details" (Price (n items), Discount, Coupon, Delivery **FREE** — no struck amount, since none exists), Total, green "You save ₹X", orange "Place order". Empty state: "Your cart is empty" + "Shop now". Phone: sticky bottom bar (MRP struck, total, "View price details" scrolls to summary, Place order).
- [ ] **Step 3:** Checkout as three accordion steps. Step 1 Login shown only when signed out: email field + "Continue" → `/signin/?next=/checkout-delivery-step-one/&email=<typed>`; `GoogleSignIn`; "New to Prigamart? Create an account" → `/signup/?next=…`. Signed in → collapsed "Signed in as <email>". Remove the checkout `AuthGate` redirect. Step 2 address cards (existing saved addresses + `AddressFields`), "Deliver here". Step 3 payment radio cards: UPI, Card, Net banking (all → existing PayU flow), Cash on Delivery (existing COD flow); note "You'll complete UPI, card and net banking payments on PayU's secure page." Orange "Pay ₹X" / "Place order" for COD. Keep all existing validation, coupon re-check and error messages.
- [ ] **Step 4:** `auth.jsx`: if `?email=` is present, prefill the email field.
- [ ] **Step 5:** `ThankYou`: animated tick (SVG stroke draw), CSS confetti (none under reduced motion), public order reference, delivery date if known, paid-by, 4-step tracker (Ordered active), "Track order" → `/my-order-history/`, "Continue shopping" → `/`.
- [ ] **Step 6:** `npm test` passes. Manual on local backend: guest → cart → checkout → sign in → address → COD → thank-you page; PayU test flow still reaches PayU; coupon FIRST15 (if configured) changes totals.

### Task 8: Home page

**Files:**
- Modify: `components/market-home.jsx`, `components/hero-slider.jsx`, `app/prigamart.css`

**Interfaces:**
- Consumes: `homepageSlides` / `defaultHero` (`lib/home-banner.mjs`, unchanged), `ProductFeed`.

- [ ] **Step 1:** Restyle `hero-slider.jsx` to the approved hero: gradient slides (blue / orange / navy), headline, sub-copy, orange CTA with shine, floating product cards, auto-advance every 5 s with a progress bar, arrows, dots, pause on hover and when the tab is hidden, swipe on phone. Slide text keeps coming from `homepageSlides`.
- [ ] **Step 2:** `market-home.jsx`: category circles, deal row with live countdown to midnight IST, offer tiles, existing product sections, then `ProductFeed` titled "Suggested for you" (params `sort=newest`). Scroll-reveal sections via one `IntersectionObserver`.
- [ ] **Step 3:** `npm test` passes; existing `tests/home-banner.test.mjs` still passes. Manual: hero rotates, pauses on hover, feed loads at the bottom, reduced-motion stops all motion.

### Task 9: Launch content — policies, titles, share previews, robots, sitemap

**Files:**
- Create: `lib/policies.mjs`, `components/policy-page.jsx`, `lib/seo.mjs`, `tests/policies.test.mjs`, `tests/seo.test.mjs`, `app/robots.js`, `app/sitemap.js`, `public/og-default.png` (1200×630, made once with `sharp` from an SVG: blue background, "Prigamart" wordmark, "Shop more. Save more.")
- Modify: `components/page-content.jsx` (route policy slugs to `PolicyPage`), `app/[...slug]/page.jsx` (`generateMetadata`), `app/category/[slug]/page.jsx` (`generateMetadata`), `app/layout.jsx` (root metadata)

**Interfaces:**
- Produces: `policyPages: Record<'about'|'return-policy'|'privacy-policy'|'terms-policy', { title, description, sections: { heading, paragraphs: string[] }[] }>`; `PLACEHOLDERS` array (the six strings in Global Constraints); `pageTitles: Record<slug, { title, description }>` for every slug in `lib/site-pages.mjs`; `productMeta(product, siteUrl): { title, description, openGraph, twitter }`; `categoryMeta(category, firstImage, siteUrl)` same shape; `DEFAULT_OG_IMAGE = '/og-default.png'`.

- [ ] **Step 1: Write the failing tests:**
  - `policies.test.mjs`: every page's text contains no `Unimart` and no `Bootstrap`; `terms-policy` and `privacy-policy` contain `[Legal entity name]` and `[Grievance officer name and contact]`; `return-policy` mentions "Cash on Delivery" refunds to a bank account and that the return window is shown on each product page.
  - `seo.test.mjs`: every `rootPages`/`informationPages` slug has a title without `Bootstrap`; `productMeta({ name: 'Saree', price: '592.00', images: [] }, 'https://x').openGraph.images[0].url` ends with `/og-default.png`; with an image it uses the product image; title is `'Saree — ₹592'`.
- [ ] **Step 2:** `npm test` — FAIL.
- [ ] **Step 3:** Write `lib/policies.mjs` copy for a multi-seller marketplace following the business rules: independent sellers list and fulfil; Prigamart books couriers; return window set per category, a product may have a shorter window or no returns, shown on the product page; refunds to the original payment method, COD refunds to the customer's bank account; online payments through PayU; grievance contact and legal entity as placeholders. `components/policy-page.jsx` renders title, sections and a highlighted placeholder style (`mark`). Route `about`, `return-policy`, `privacy-policy`, `terms-policy` to it in `page-content.jsx`.
- [ ] **Step 4:** `lib/seo.mjs` + metadata: root `title: { default: 'Prigamart | Online Shopping', template: '%s | Prigamart' }`, Open Graph/Twitter defaults with `DEFAULT_OG_IMAGE`. `[...slug]` uses `pageTitles[slug]`; for `page.kind === 'product'` fetch the product server-side (`API_BASE + '/products/' + id + '/'`, short revalidate, ignore errors → generic title) and use `productMeta`. Category page uses `categoryMeta`.
- [ ] **Step 5:** `app/robots.js`: allow all, disallow `/account-info/`, `/cart/`, `/checkout-delivery-step-one/`, `/checkout-thankyou/`, `/wishlist/`, `/my-order-history/`, `/signin/`, `/signup/`, `/reset-password/`; `sitemap` URL. `app/sitemap.js`: home, `/shop/`, `/home/categories`, policy pages, every category (`categoryUrl`), products from `/products/?page=N&page_size=100` until `next` is null (cap 50 pages), each via `productUrl`.
- [ ] **Step 6:** `npm test` — PASS. `npm run build` passes. Manual: view source of a product page shows `og:image`, `og:title`; `/robots.txt` and `/sitemap.xml` load; policy pages show placeholders highlighted.

### Task 10: Final check

- [ ] **Step 1:** `npm test` and `npm run build` pass.
- [ ] **Step 2:** `grep -rn -i "unimart\|bootstrap5" app components lib` returns nothing (internal ids excluded).
- [ ] **Step 3:** Browser pass at 1280 px and 375 px, light and dark: home, `/shop/`, one category, product, cart (guest + signed in), checkout to COD thank-you, policy pages. Reduced motion on: nothing animates.
- [ ] **Step 4:** Report changed files to the owner; do not commit.
