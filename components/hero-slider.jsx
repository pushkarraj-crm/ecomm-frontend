'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { homepageSlides } from '@/lib/home-banner.mjs';
import { HERO_COLLAGE_ROTATE_MS, collagePage } from '@/lib/home-rows.mjs';
import { useResource } from './store-provider';
import { API_BASE, lowestPrice, money } from '@/lib/api.mjs';
import { productUrl } from '@/lib/product-url.mjs';

// Fire-and-forget counter for seller ads; the server ignores ads that are not live.
function adBeacon(id, event) {
  const url = `${API_BASE}/ads/${id}/${event}/`;
  try {
    if (!navigator.sendBeacon?.(url))
      fetch(url, { method: 'POST', keepalive: true, mode: 'no-cors' }).catch(() => {});
  } catch {}
}

const TONES = ['navy', 'sun', 'sky', 'teal'];
const DELAY = 5000;

// Flipkart-style row of wide banner cards: ~2 visible on desktop, one (plus a peek) on phone.
// `collage`: real product photos for the default "New arrivals" card, 3 at a time,
// rotating every HERO_COLLAGE_ROTATE_MS.
export default function HeroSlider({ collage = [], content: providedContent }) {
  const content = useResource('/products/store-content/', {
    public: true,
    enabled: providedContent === undefined,
  });
  const slides = homepageSlides(
    providedContent === undefined ? content.data : providedContent,
  );
  slides.unshift({ id: 'christmas-sale', christmas: true });
  const featured = collage.find(({ product }) => product.id === 7);
  const track = useRef(null);
  const [index, setIndex] = useState(0);
  const [hold, setHold] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(true);
  const [collageAt, setCollageAt] = useState(0);
  const seenAds = useRef(new Set());
  const running = !hold && !hidden && !reducedMotion && slides.length > 1;

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReducedMotion(preference.matches);
    const vis = () => setHidden(document.visibilityState === 'hidden');
    update();
    vis();
    preference.addEventListener('change', update);
    document.addEventListener('visibilitychange', vis);
    return () => {
      preference.removeEventListener('change', update);
      document.removeEventListener('visibilitychange', vis);
    };
  }, []);
  useEffect(() => {
    if (collage.length <= 3 || reducedMotion) return;
    const timer = setInterval(() => setCollageAt((v) => v + 1), HERO_COLLAGE_ROTATE_MS);
    return () => clearInterval(timer);
  }, [collage.length, reducedMotion]);

  function scrollToCard(i) {
    const el = track.current;
    const card = el?.children[(i + slides.length) % slides.length];
    if (card)
      el.scrollTo({ left: card.offsetLeft - el.offsetLeft, behavior: 'smooth' });
  }
  // Auto-advance one card; wrap to the start once the last card is in view.
  useEffect(() => {
    if (!running) return;
    const timer = setTimeout(() => {
      const el = track.current;
      if (!el) return;
      const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 8;
      scrollToCard(atEnd ? 0 : index + 1);
    }, DELAY);
    return () => clearTimeout(timer);
  }, [running, index, slides.length]); // eslint-disable-line react-hooks/exhaustive-deps

  // Active card = the one nearest the left edge; also counts sponsored impressions.
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const onScroll = () => {
      const cards = [...el.children];
      let best = 0;
      cards.forEach((card, i) => {
        if (
          Math.abs(card.offsetLeft - el.offsetLeft - el.scrollLeft) <
          Math.abs(cards[best].offsetLeft - el.offsetLeft - el.scrollLeft)
        )
          best = i;
      });
      setIndex(best);
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    const seen = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          const id = Number(entry.target.dataset.ad);
          if (!entry.isIntersecting || !id || seenAds.current.has(id)) return;
          seenAds.current.add(id); // one impression per ad per page view
          adBeacon(id, 'impression');
        }),
      { root: el, threshold: 0.6 },
    );
    el.querySelectorAll('[data-ad]').forEach((card) => seen.observe(card));
    return () => {
      el.removeEventListener('scroll', onScroll);
      seen.disconnect();
    };
  }, [slides.length]);

  return (
    <section
      className="pg-bn storefront-container"
      aria-label="Featured offers"
      aria-roledescription="carousel"
      onPointerEnter={(e) => e.pointerType === 'mouse' && setHold(true)}
      onPointerLeave={() => setHold(false)}
      onFocusCapture={(e) => e.target.matches(':focus-visible') && setHold(true)}
      onBlurCapture={(e) =>
        !e.currentTarget.contains(e.relatedTarget) && setHold(false)
      }
    >
      <div className="pg-bn-track" ref={track}>
        {slides.map((slide, i) => {
          const label = `${i + 1} of ${slides.length}`;
          if (slide.christmas)
            return (
              <Link
                key={slide.id}
                href={featured ? productUrl(featured.product) : '/shop/'}
                className="pg-bn-card pg-christmas"
              >
                {featured && <img src={featured.image} alt="" width="150" height="194" />}
                <div className="pg-christmas-copy">
                  <strong>Christmas <i>Sale</i></strong>
                  {featured && (
                    <>
                      <b>White Cotton Maxi Skirt</b>
                      <small>From {money(lowestPrice(featured.product))}</small>
                    </>
                  )}
                  <span>Shop now →</span>
                </div>
              </Link>
            );
          if (slide.sponsored)
            return (
              <div
                key={slide.id}
                className="pg-bn-card pg-bn-ad"
                role="group"
                aria-roledescription="slide"
                aria-label={`${label}, sponsored`}
                data-ad={slide.ad_id}
              >
                <Link
                  href={slide.button_link}
                  aria-label={`Sponsored: ${slide.image_alt}`}
                  onClick={() => adBeacon(slide.ad_id, 'click')}
                >
                  <img
                    src={slide.image}
                    alt=""
                    width="1600"
                    height="600"
                    loading="lazy"
                  />
                </Link>
                <span className="pg-bn-adtag" aria-hidden="true">
                  AD
                </span>
              </div>
            );
          const tiles = slide.photos?.length
            ? slide.photos.map((image, k) => ({ product: { id: k }, image }))
            : slide.collage
              ? collagePage(collage, collageAt, 3)
              : [];
          return (
            <Link
              key={slide.id ?? i}
              href={slide.button_link}
              className={`pg-bn-card tone-${TONES[i % TONES.length]}`}
              role="group"
              aria-roledescription="slide"
              aria-label={`${label}: ${slide.title.replace(/\n/g, ' ')}`}
            >
              <span className="pg-bn-copy">
                {slide.eyebrow && <small>{slide.eyebrow}</small>}
                <strong>{slide.title}</strong>
                {slide.price && (
                  <b className="pg-bn-price">
                    From {slide.price} <span>onwards</span>
                  </b>
                )}
                {slide.subtitle && <span>{slide.subtitle}</span>}
                <em>
                  {slide.button_text} <span aria-hidden="true">→</span>
                </em>
              </span>
              {tiles.length ? (
                <span className={`pg-bn-collage n${tiles.length}`} aria-hidden="true">
                  {tiles.map(({ product, image }) => (
                    <img key={product.id} src={image} alt="" width="200" height="200" />
                  ))}
                </span>
              ) : slide.image ? (
                <img
                  className="pg-bn-art"
                  src={slide.image}
                  alt=""
                  width="1536"
                  height="1024"
                  fetchPriority={i === 0 ? 'high' : 'auto'}
                  loading={i < 2 ? 'eager' : 'lazy'}
                />
              ) : null}
            </Link>
          );
        })}
      </div>
      {slides.length > 1 && (
        <>
          <button
            type="button"
            className="pg-bn-arrow prev"
            aria-label="Previous banner"
            onClick={() => scrollToCard(index - 1)}
          >
            ‹
          </button>
          <button
            type="button"
            className="pg-bn-arrow next"
            aria-label="Next banner"
            onClick={() => scrollToCard(index + 1)}
          >
            ›
          </button>
          <div className="pg-bn-dots">
            {slides.map((item, i) => (
              <button
                key={item.id ?? i}
                type="button"
                aria-label={`Show banner ${i + 1}`}
                aria-current={index === i ? 'true' : undefined}
                onClick={() => scrollToCard(i)}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
