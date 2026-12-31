'use client';
import Link from 'next/link';
import { categoryUrl } from '@/lib/categories.mjs';
import { discountPercent } from '@/lib/pricing.mjs';
import { offerText } from '@/lib/offers.mjs';
import { awayText, returnText } from '@/lib/product-info.mjs';
import { productUrl } from '@/lib/product-url.mjs';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { money, media, productImages, request } from '@/lib/api.mjs';
import { useResource, useStore } from './store-provider';
import { useAddToCart } from './add-to-cart';
import DeliveryCheck from './delivery-check';
import { ProductCard } from './catalog';
import { rememberView } from '@/lib/recent-views.mjs';
import { trackClick } from '@/lib/product-stats.mjs';
import ProductFeed from './product-feed';
import { ProductDetails } from './product-parts';
import MarketIcon from './market-icon';
import ProductSeller from './product-seller';
import { Empty, ErrorState, Loading } from './ui';
export default function Product({ productId }) {
  const query = useSearchParams(),
    id = productId || query.get('product_id'),
    router = useRouter(),
    pathname = usePathname();
  const resource = useResource(
    id ? '/products/' + encodeURIComponent(id) + '/' : null,
    { public: true },
  );
  const related = useResource(
    resource.data?.category
      ? '/products/?category=' + resource.data.category + '&page=1&page_size=8'
      : null,
    { public: true },
  );
  const { session, notify, wishlist, toggleWish, codEnabled, coupons } = useStore();
  const { addToCart, busy: adding } = useAddToCart();
  const [variantId, setVariantId] = useState(''),
    [quantity, setQuantity] = useState(1),
    [photo, setPhoto] = useState(0),
    [busy, setBusy] = useState(false),
    [sellerPanel, setSellerPanel] = useState(null),
    [shareUrl, setShareUrl] = useState('');
  const zoom = useRef(null);
  const tracked = useRef(null);
  useEffect(() => {
    const p = resource.data;
    if (!p || String(p.id) !== String(id)) return;
    setVariantId(
      String(
        (p.variants || []).find((v) => Number(v.stock) > 0)?.id ||
          p.variants?.[0]?.id ||
          '',
      ),
    );
    setQuantity(1);
    setPhoto(0);
    if (tracked.current !== String(p.id)) {
      tracked.current = String(p.id);
      rememberView(p);
      trackClick(p.id);
    }
  }, [resource.data, id]);
  useEffect(() => {
    setShareUrl(window.location.href);
  }, [pathname]);
  useEffect(() => {
    if (resource.data && String(resource.data.id) === String(id)) {
      const canonical = productUrl(resource.data);
      if (pathname !== canonical) router.replace(canonical);
    }
  }, [resource.data, pathname, router, id]);
  if (!id)
    return (
      <Empty title="Choose a product">
        <p>Browse the catalog to see product details.</p>
      </Empty>
    );
  if (resource.loading || (resource.data && String(resource.data.id) !== String(id)))
    return <Loading text="Loading product…" />;
  if (resource.error)
    return <ErrorState error={resource.error} retry={resource.reload} />;
  const p = resource.data;
  if (!p) return null;
  const variant = (p.variants || []).find((v) => String(v.id) === variantId),
    images = productImages(p, variant);
  const fallback = images.length ? images : productImages(p);
  function login() {
    if (session && !session.seller) return true;
    router.push('/signin/?next=' + encodeURIComponent(productUrl(p)));
    return false;
  }
  function add(e, buyNow = false) {
    e.preventDefault();
    if (unavailable || away) return;
    addToCart({ product: p, variant, quantity: selectedQuantity, image: fallback[0] || '', buyNow });
  }
  async function review(e) {
    e.preventDefault();
    if (busy || !login()) return;
    const form = e.currentTarget,
      d = new FormData(form);
    setBusy(true);
    try {
      await request('/products/review/', {
        method: 'POST',
        body: {
          product_id: p.id,
          rating: Number(d.get('rating')),
          comment: d.get('comment'),
        },
      });
      form.reset();
      notify('Your review was submitted.');
      resource.reload();
    } catch (e) {
      notify(e.message, true);
    } finally {
      setBusy(false);
    }
  }
  const price = Number(variant?.price),
    mrp = Number(variant?.original_price),
    off = discountPercent(price, mrp),
    stock = Math.max(0, Number(variant?.stock) || 0),
    selectedQuantity = Math.max(1, Math.min(quantity, stock || 1)),
    // Quality-blocked products keep their page but cannot be bought.
    away =
      awayText(p.seller_away_until) ||
      (p.quality_blocked ? 'Currently unavailable' : ''),
    unavailable = busy || adding || Boolean(away) || stock === 0,
    index = Math.min(photo, Math.max(fallback.length - 1, 0)),
    others = (related.data?.results || related.data || [])
      .filter((item) => item.id !== p.id)
      .slice(0, 8),
    saved = wishlist.includes(String(p.id)),
    reviewCount = Number(p.review_count) || 0,
    rating = reviewCount > 0 && p.average_rating != null
      ? Number(p.average_rating).toFixed(1)
      : null,
    shareText = encodeURIComponent(`${p.name} ${shareUrl}`);
  const pick = (v) => {
    setVariantId(String(v.id));
    setQuantity(1);
    setPhoto(0);
  };
  return (
    <section className="pg-pdp">
      <div className="container">
        <p className="pg-crumbs">
          <Link href="/shop/">Shop</Link> / {p.name}
        </p>
        <div className="pg-pdp-grid">
          <div className="pg-pdp-left">
            <div className="pg-gallery">
              <div className="pg-thumbs">
                {fallback.map((src, i) => (
                  <button
                    type="button"
                    key={src}
                    onClick={() => setPhoto(i)}
                    aria-label={`View image ${i + 1}`}
                    aria-pressed={index === i}
                  >
                    <img src={src} width="72" height="86" alt="" loading="lazy" />
                  </button>
                ))}
              </div>
              <div className="pg-stage-wrap">
                <button
                  type="button"
                  className="pg-stage"
                  aria-label="Enlarge image"
                  disabled={!fallback.length}
                  onClick={() => zoom.current?.showModal()}
                  onMouseMove={(e) => {
                    const r = e.currentTarget.getBoundingClientRect();
                    e.currentTarget.firstElementChild?.style.setProperty(
                      'transform-origin',
                      `${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`,
                    );
                  }}
                >
                  {fallback.length ? (
                    <img
                      src={fallback[index]}
                      alt={p.name}
                      width="620"
                      height="560"
                      fetchPriority="high"
                    />
                  ) : (
                    <span>Image unavailable</span>
                  )}
                </button>
                {off > 0 && <span className="pg-disc">{off}% OFF</span>}
                <button
                  type="button"
                  className={`pg-wish${saved ? ' on' : ''}`}
                  aria-pressed={saved}
                  aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'}
                  onClick={() => toggleWish(p.id)}
                >
                  {saved ? '♥' : '♡'}
                </button>
                <a
                  className="pg-share"
                  href={`https://wa.me/?text=${shareText}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Share on WhatsApp (opens in a new tab)"
                  title="Share on WhatsApp"
                >
                  <MarketIcon name="whatsapp" size={23} />
                </a>
              </div>
              <dialog
                className="market-image-dialog"
                aria-label={`${p.name} enlarged image`}
                ref={zoom}
              >
                <button
                  type="button"
                  aria-label="Close image"
                  onClick={() => zoom.current?.close()}
                >
                  ×
                </button>
                {fallback.length > 0 && <img src={fallback[index]} alt={p.name} />}
              </dialog>
            </div>
            {away ? (
              <p className="pg-away pg-desk" role="status">
                {away}
              </p>
            ) : (
              <div className="pg-buy pg-desk">
                <button
                  type="button"
                  className="pg-btn-outline"
                  disabled={unavailable}
                  onClick={(e) => add(e)}
                >
                  Add to cart
                </button>
                <button
                  type="button"
                  className="pg-btn-primary"
                  disabled={unavailable}
                  onClick={(e) => add(e, true)}
                >
                  Buy now
                </button>
              </div>
            )}
            <div className="pg-assure pg-desk">
              <div>
                <b>✔</b> 100% original
              </div>
              <div>
                <b>↩</b> {returnText(p)}
              </div>
              <div>
                <b>🔒</b> Safe checkout
              </div>
            </div>
          </div>
          <div className="pg-pdp-info">
            <h1 className="pg-ptitle">{p.name}</h1>
            <a className="pg-rating" href="#reviews"
              aria-label={`${rating ? `${rating} out of 5, ` : ''}${reviewCount} ${reviewCount === 1 ? 'review' : 'reviews'}`}>
              <span className={rating ? 'pg-rbox' : 'pg-rating-empty'} aria-hidden="true">
                {rating ? `${rating} ★` : '☆'}
              </span>
              <span>{reviewCount} {reviewCount === 1 ? 'review' : 'reviews'}</span>
            </a>
            {p.seller?.store_name && (
              <p className="pg-sold-by">
                <span>Sold by:- <button type="button" aria-haspopup="dialog"
                  onClick={() => setSellerPanel(p.id)}>{p.seller.store_name}</button></span>
                {p.seller.id && <Link className="pg-shop-link" href={`/shop/?seller=${encodeURIComponent(p.seller.id)}`}>View Digital Shop</Link>}
              </p>
            )}
            <div className="pg-pricebox">
              <div className="pg-pnow">
                {variant ? money(price) : 'Unavailable'}
                {off > 0 && (
                  <>
                    <s>{money(mrp)}</s>
                    <em>{off}% off</em>
                  </>
                )}
              </div>
              <div className="pg-ptax">Inclusive of taxes and delivery</div>
              {Number(variant?.prepaid_discount) > 0 && (
                <span className="pg-prepaid">
                  Extra {money(variant.prepaid_discount)} off on online payment
                </span>
              )}
              {off > 0 && (
                <span className="pg-save">You save {money(mrp - price)}</span>
              )}
            </div>
            {coupons.length > 0 && (
              <div className="pg-offers">
                <b>Offers for you</b>
                {coupons.map((c) => (
                  <div className="pg-of" key={c.code}>
                    <span>🎁</span>
                    <p>{offerText(c)}</p>
                  </div>
                ))}
              </div>
            )}
            <form onSubmit={add} className="pg-product-options">
              <div className="pg-variant-options">
                <fieldset className="pg-opt">
                  <legend>
                    Size
                    {p.size_guide && (
                      <a
                        className="pg-guide"
                        href="#size-guide"
                      >
                        Size guide
                      </a>
                    )}
                  </legend>
                  <div className="pg-chips">
                    {[
                      ...new Set((p.variants || []).map((v) => v.size || 'Standard')),
                    ].map((size) => {
                      const available = p.variants.filter(
                        (v) => (v.size || 'Standard') === size && Number(v.stock) > 0,
                      );
                      const match = available.find((v) => v.color === variant?.color) || available[0];
                      return (
                        <button
                          type="button"
                          key={size}
                          disabled={!match}
                          aria-pressed={(variant?.size || 'Standard') === size}
                          onClick={() => pick(match)}
                        >
                          {size}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>
                <fieldset className="pg-opt">
                  <legend>Colour</legend>
                  <div className="pg-chips">
                    {(p.color_options || []).length > 1 &&
                      p.color_options.map((option) => (
                        <Link
                          key={option.id}
                          className="pg-color-link"
                          href={productUrl(option)}
                          prefetch={false}
                          aria-current={
                            String(option.id) === String(p.id) ? 'page' : undefined
                          }
                          aria-label={`View ${option.color}${option.in_stock ? '' : ' (out of stock)'}`}
                        >
                          {media(option.image) && (
                            <img
                              src={media(option.image)}
                              width="40"
                              height="48"
                              alt=""
                              loading="lazy"
                            />
                          )}
                          <span>
                            {option.color}
                            {!option.in_stock && <small>Out of stock</small>}
                          </span>
                        </Link>
                      ))}
                    {((p.color_options || []).length > 1 &&
                    new Set((p.variants || []).map((v) => v.color)).size === 1
                      ? []
                      : p.variants || []
                    )
                      .filter((v) => v.size === variant?.size)
                      .map((v) => (
                        <button
                          type="button"
                          key={v.id}
                          disabled={Number(v.stock) <= 0}
                          aria-pressed={String(v.id) === variantId}
                          onClick={() => pick(v)}
                        >
                          {v.color || 'Standard'}
                        </button>
                      ))}
                  </div>
                </fieldset>
              </div>
              <div className="pg-qtyrow">
                <span id="product-quantity-label">Quantity</span>
                <div className="pg-quantity-stepper" role="group" aria-labelledby="product-quantity-label">
                  <button type="button" aria-label="Decrease quantity"
                    disabled={unavailable || selectedQuantity <= 1}
                    onClick={() => setQuantity(selectedQuantity - 1)}>−</button>
                  <output aria-live="polite">{selectedQuantity}</output>
                  <button type="button" aria-label="Increase quantity"
                    disabled={unavailable || selectedQuantity >= stock}
                    onClick={() => setQuantity(selectedQuantity + 1)}>+</button>
                </div>
                <span className="pg-stock">
                  {stock <= 0
                    ? 'Currently out of stock'
                    : stock <= 5
                      ? `Only ${stock} left in stock`
                      : 'In stock'}
                </span>
              </div>
            </form>
            <div className="pg-deliv">
              <DeliveryCheck />
              <div className="pg-perks">
                {codEnabled && (
                  <div>
                    <span>💵</span>Cash on Delivery<small>Pay when it arrives</small>
                  </div>
                )}
                <div>
                  <span>↩</span>
                  {returnText(p)}
                  <small>On eligible orders</small>
                </div>
                <div>
                  <span>🔒</span>Secure payment
                  <small>{codEnabled ? 'UPI, cards, COD' : 'UPI and cards'}</small>
                </div>
              </div>
            </div>
          </div>
        </div>
        <ProductDetails
          p={p}
          variant={variant}
          review={review}
          busy={busy || adding}
        />
        {p.seller && sellerPanel === p.id && (
          <ProductSeller product={p} onClose={() => setSellerPanel(null)} />
        )}
        {others.length > 0 && (
          <section className="pg-similar">
            <div className="market-section-heading">
              <h2>Similar products</h2>
              <Link href={categoryUrl({ id: p.category, slug: p.category_slug })}>
                View all →
              </Link>
            </div>
            <div className="pg-similar-row">
              {others.map((item) => (
                <ProductCard key={item.id} product={item} />
              ))}
            </div>
          </section>
        )}
        <ProductFeed
          title="More products for you"
          exclude={[p.id, ...others.map((item) => item.id)]}
        />
      </div>
      {away ? (
        <p className="pg-away pg-stickybuy" role="status">
          {away}
        </p>
      ) : (
        <div className="pg-stickybuy">
          <div className="pg-sp">
            <b>{variant ? money(price) : '—'}</b>
            {off > 0 && <s>{money(mrp)}</s>}
          </div>
          <button
            type="button"
            className="pg-btn-outline"
            disabled={unavailable}
            onClick={(e) => add(e)}
          >
            Add to cart
          </button>
          <button
            type="button"
            className="pg-btn-primary"
            disabled={unavailable}
            onClick={(e) => add(e, true)}
          >
            Buy now
          </button>
        </div>
      )}
    </section>
  );
}
