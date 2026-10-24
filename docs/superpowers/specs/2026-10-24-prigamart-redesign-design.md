# Prigamart storefront redesign and launch content — design

Date: 2026-10-24 · Status: approved previews, awaiting doc review · Repo: `Frontend` (Next.js 16 storefront)

## Goal

Make the storefront look and feel "Flipkart level" under the new name **Prigamart**, and remove the launch blockers found in the storefront audit (template legal text, template page titles, no share previews). Owner handles git: the build edits files only, no commits or pushes.

## Approved previews (source of truth for the look)

Throwaway HTML previews in `.superpowers/brainstorm/14432-1792767260/content/` (git-ignored). The build matches them; it does not copy their code.

| Page | Preview file |
|---|---|
| Home | `prigamart-home-v4b.html` |
| Product | `prigamart-product-v5d.html` |
| All products + one category | `prigamart-listing-v6.html` (Page switch at top) |
| Cart, checkout, order placed | `prigamart-cart-v7.html` (Page switch at top) |

## Brand

- Name **Prigamart** everywhere customers see it: header, footer, page titles, meta, emails/invoice text rendered by the storefront. Logo comes later — use a text logo ("Priga" blue + "mart" orange) with the current cart icon until then.
- Colours: blue `#1565E0` (light `#3D86FF`, soft `#EAF2FF`), orange `#FF8F00` / `#FFB300` (soft `#FFF4E3`), dark navy `#0B1D4A`, discount badge `#FF6D00`. Orange is the main call-to-action colour (Buy now, Place order, Pay) — the owner asked for orange to play a bigger role.
- Font: Poppins (Google Fonts), soft rounded cards (14–22 px radius), light shadows.
- Dark mode: the site already has a theme toggle. Keep it working; define the new colours as CSS variables with dark values.

## Shared pieces

1. **Navbar — "three rows"** (chosen option 1)
   - Thin dark strip: free delivery · Cash on Delivery | Sell on Prigamart · Track order · Help.
   - Main row: logo, large search with "All ▾" category picker and the existing search suggestions, Login / Wishlist / Cart with count.
   - Category bar: "☰ All categories" button + top category links, orange underline on hover/active.
   - Phone: logo + icons on one row, full-width search below, bottom tab bar (Home, Categories, Wishlist, Account, Cart).
2. **Offer ticker** under the navbar: slow scrolling line (free delivery, COD, FIRST15, easy returns). Text comes from one list in code.
3. **Product card**: image with hover zoom, discount badge, heart (wishlist), name, variant line, price + struck MRP, rating, Add to cart. Used on every grid.
4. **Endless product feed** ("Suggested for you" on home, "More products for you" on product page, the whole grid on listing pages): loads the next page of products when the user nears the bottom, 8 shimmer placeholder cards while loading, stops when the API has no next page, shows a "You've seen it all" end line. Uses `IntersectionObserver` on a sentinel. On error: show "Couldn't load more — Try again" button, never a blank end. Also keep a plain "Load more" button for keyboard / screen-reader users.
5. **Footer** stays reachable on pages without an endless feed; on feed pages it appears once the feed ends.
6. **Animations**: scroll reveal, card hover lift, heart/cart pop, button shine. All switched off under `prefers-reduced-motion`.

## Pages

### Home
Auto-rotating 3-slide gradient hero (5 s, progress bar, arrows, dots, floating product cards, pauses on hover), category circles, deal rows with live countdown, offer tiles, existing home product sections, then the endless "Suggested for you" feed. Hero slides keep using the existing banner data (`lib/home-banner.mjs`) so the owner can change them.

### Product page
- Desktop: two columns. Left = thumbnails + main image (hover zoom, wishlist, WhatsApp share) with **Add to cart / Buy now under the image; this whole column stays in view while scrolling** (sticky). Under the buttons, three trust badges (100% original · Easy returns · Safe checkout) so the column is never empty.
- Right: seller line with verified badge, title, rating, price box (price, MRP, % off, "You save ₹"), available offers, colour swatches (switch image), size, quantity, stock warning, pincode delivery check (existing `delivery-check`), perks (COD, return window, secure payment), seller card.
- Below: tabs (Product details, Specifications, Reviews, Returns), Similar products, then the endless feed.
- Phone: one column, thumbnails under the image, sticky bottom bar with price + Add to cart + Buy now.
- The return window shown is the product's real window (category default or product override), not a fixed "2-day".

### Listing pages — All products (`/shop/`) and one category (`/category/<slug>/`)
- Same layout for both. All products: breadcrumb "Home › All products", nothing ticked. Category page: full breadcrumb, that category already ticked.
- Header: title + product count, quick-pick chips (category page: sub-types; all products: top categories), sort tabs, applied-filter chips (tap ✕ to remove, Clear all).
- **Desktop filter sidebar** (sticky, scrolls on its own):
  - **Category: every category as tick boxes in a tree** (main → sub → type), search box, "Show all categories". Reuse the existing `components/category-filter.jsx` tree.
  - Price: slider + "Under ₹499 / ₹999 / ₹1,499" chips.
  - Customer rating (4★ & above, 3★ & above), Colour swatches, Size, In stock.
- **Phone**: sticky "⇅ Sort | ⚙ Filter (n)" bar; each opens a bottom sheet; Filter sheet has "Show results".
- Grid: 4 per row desktop, 2 per row phone, endless feed.
- Filters and sort live in the URL query so links can be shared and Back works.

### Cart (`/cart/`)
Steps bar (Cart → Address → Payment). Deliver-to pincode with Change. Items with image, variant, seller, price/MRP/% off, qty −/+, Save for later, Remove, per-item delivery date. Coupon box. Sticky right "Price details": price (n items), discount, coupon, delivery **FREE** (shipping is already inside the price), total, "You save". Orange Place order. Empty-cart state with Shop now. Phone: sticky bottom bar (MRP struck, total, View price details, Place order).

### Checkout (`/checkout-delivery-step-one/`)
One page, three steps that open in turn:
1. **Login** — only here, never before. Email continue or Google (existing auth). Cart is kept. Already signed in → step shows "Signed in as …" with Change.
2. **Delivery address** — saved addresses as radio cards with "Deliver here"; Add new address form (existing address fields and validation).
3. **Payment** — UPI, Card, Net banking (all through PayU's hosted page) or Cash on Delivery. Pay button shows the total.

Price summary stays on the right (desktop) / bottom bar (phone). The existing coupon preview, address saving, COD and PayU flows in `components/checkout.jsx` are kept; only the layout changes.

### Order placed (`/checkout-thankyou/`)
Animated tick, confetti (skipped under reduced motion), order number (public order reference), delivery date, paid-by, 4-step tracker, Track order / Continue shopping.

## Launch content

1. **Policy pages** (`/about/`, `/return-policy/`, `/privacy-policy/`, `/terms-policy/`, `/help-center/`): replace template text with Prigamart text written for a multi-seller marketplace. Must match the business rules: return window set per category (product may be shorter or no returns), refunds to original payment method (COD → bank account), sellers fulfil and platform books couriers, PayU for online payments. Undecided details appear as clearly visible placeholders: `[Legal entity name]`, `[Registered address]`, `[Support email]`, `[Support phone]`, `[Grievance officer name and contact]`, `[GSTIN]`. Owner fills these before launch.
2. **Page titles and descriptions**: root title "Prigamart | Online Shopping", template `%s | Prigamart`; every page gets a real title (no "eCommerce Bootstrap5 Template"). Product pages: product name + price; category pages: category name.
3. **Share previews** (WhatsApp, Facebook, X): Open Graph + Twitter tags — product image, name and price on product pages; category name + first product image on category pages; a default Prigamart image elsewhere.
4. **Search engine files**: `app/robots.js` (block account, cart, checkout, wishlist pages) and `app/sitemap.js` (home, shop, categories, product pages from the API).

## Out of scope / needs backend first

The backend product list supports: search, category (tree), seller, price range, size, colour, in stock, minimum rating; sorts `price_asc`, `price_desc`, `newest`, `oldest`, `name_*`; page-number paging. So:

- **Build now** with: Relevance (default), Price low→high, Price high→low, Newest; filters category, price, rating, colour, size, in stock.
- **Later (small backend change)**: Discount filter (30/50/70%+), Popularity and Biggest-discount sort, COD-only filter.
- **Later (needs product attributes)**: Fabric, Occasion filters.
- Not in this work: login / account / order-history redesign, real logo, PayU live mode (Phase 4), wishlist sync to backend.

## Testing

- Existing `npm test` keeps passing; add small tests for new pure helpers (price/discount maths, filter ⇄ URL query, feed "has next page").
- `npm run build` passes.
- Manual check in the browser at desktop and phone width: each page above, endless feed end + error state, filters/sort in URL, checkout login → address → payment with COD on local backend, reduced-motion.
- Dark mode still readable.

## Build order

1. Theme tokens, font, navbar, footer, product card, ticker.
2. Home (hero + feed).
3. Listing pages.
4. Product page.
5. Cart, checkout, order placed.
6. Launch content (policies, titles, share tags, robots, sitemap).

Each step leaves the site working, so the owner can deploy after any of them.
