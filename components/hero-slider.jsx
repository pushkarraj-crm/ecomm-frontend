'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { defaultHero, homepageSlides } from '@/lib/home-banner.mjs';
import { productUrl } from '@/lib/product-url.mjs';
import { HERO_COLLAGE_ROTATE_MS, collagePage } from '@/lib/home-rows.mjs';
import { useResource } from './store-provider';
import { API_BASE } from '@/lib/api.mjs';

// Fire-and-forget counter for seller ads; the server ignores ads that are not live.
function adBeacon(id, event) {
  const url = `${API_BASE}/ads/${id}/${event}/`;
  try {
    if (!navigator.sendBeacon?.(url))
      fetch(url, { method: 'POST', keepalive: true, mode: 'no-cors' }).catch(() => {});
  } catch {}
}

const TONES = ['blue', 'orange', 'navy'];
const DELAY = 5000;

// `collage`: pool of real product photos shown, 4 at a time, instead of the stock art
// on the default (no owner image) slide; the visible 4 rotate every HERO_COLLAGE_ROTATE_MS.
export default function HeroSlider({ collage = [] }) {
  const content = useResource('/products/store-content/', { public: true });
  const slides = homepageSlides(content.data);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(true);
  const [collageAt, setCollageAt] = useState(0);
  const collageHold = useRef(false),
    collageDue = useRef(false);
  const rotates = collage.length > 4;
  useEffect(() => {
    if (!rotates || window.matchMedia('(prefers-reduced-motion: reduce)').matches)
      return;
    const timer = setInterval(() => {
      // while hovered/focused, remember the tick and advance once the pointer/focus leaves
      if (collageHold.current) collageDue.current = true;
      else setCollageAt((value) => value + 1);
    }, HERO_COLLAGE_ROTATE_MS);
    return () => clearInterval(timer);
  }, [rotates]);
  function holdCollage(on) {
    collageHold.current = on;
    if (!on && collageDue.current) {
      collageDue.current = false;
      setCollageAt((value) => value + 1);
    }
  }
  const seenAds = useRef(new Set());
  const touch = useRef(null);
  const swiped = useRef(false);
  const current = Math.min(index, slides.length - 1);
  const running =
    playing && !hovered && !focused && !hidden && !reducedMotion && slides.length > 1;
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
    setIndex(0);
  }, [content.data]);
  useEffect(() => {
    if (!running) return;
    const timer = setTimeout(
      () => setIndex((value) => (value + 1) % slides.length),
      DELAY,
    );
    return () => clearTimeout(timer);
  }, [running, current, slides.length]);
  useEffect(() => {
    const slide = slides[current];
    if (!slide?.sponsored || hidden || seenAds.current.has(slide.ad_id)) return;
    seenAds.current.add(slide.ad_id); // one impression per ad per page view
    adBeacon(slide.ad_id, 'impression');
  }, [current, slides, hidden]);
  function choose(value) {
    setIndex((value + slides.length) % slides.length);
  }
  return (
    <section
      className="pg-hero storefront-container"
      aria-label="Featured collections"
      aria-roledescription="carousel"
      onPointerEnter={(event) => {
        if (event.pointerType === 'mouse') setHovered(true);
      }}
      onPointerLeave={() => setHovered(false)}
      onFocusCapture={(event) => {
        // keyboard focus only: a mouse click on a dot/arrow must not leave it paused
        if (event.target.matches(':focus-visible')) setFocused(true);
      }}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
      }}
      onClickCapture={(event) => {
        if (swiped.current) {
          swiped.current = false;
          event.preventDefault();
          event.stopPropagation();
        }
      }}
      onPointerDown={(event) => {
        if (event.pointerType !== 'mouse') touch.current = event.clientX;
      }}
      onPointerUp={(event) => {
        if (touch.current == null) return;
        const dx = event.clientX - touch.current;
        touch.current = null;
        if (Math.abs(dx) > 40) {
          swiped.current = true;
          setTimeout(() => (swiped.current = false), 350);
          choose(current + (dx < 0 ? 1 : -1));
        }
      }}
      onPointerCancel={() => {
        touch.current = null;
      }}
    >
      <div className="pg-hero-bg" aria-hidden="true">
        <i className="b1" />
        <i className="b2" />
        <i className="b3" />
      </div>
      <div className="pg-hero-slides" aria-live={running ? 'off' : 'polite'}>
        {slides.map((slide, i) => {
          if (slide.sponsored)
            return (
              <div
                key={slide.id}
                className={`pg-slide pg-slide-ad${i === current ? ' on' : ''}`}
                role="group"
                aria-roledescription="slide"
                aria-label={`${i + 1} of ${slides.length}, sponsored`}
                aria-hidden={i === current ? undefined : 'true'}
                inert={i === current ? undefined : true}
              >
                <Link
                  href={slide.button_link}
                  className="pg-ad-link"
                  aria-label={`Sponsored: ${slide.image_alt}`}
                  onClick={() => adBeacon(slide.ad_id, 'click')}
                >
                  <img
                    src={slide.image}
                    alt={slide.image_alt}
                    width="1600"
                    height="600"
                  />
                </Link>
                <span className="pg-ad-label" aria-hidden="true">
                  Sponsored
                </span>
              </div>
            );
          const tiles =
            slide.id === defaultHero.id ? collagePage(collage, collageAt) : [];
          return (
            <div
              key={slide.id ?? i}
              className={`pg-slide tone-${TONES[i % TONES.length]}${i === current ? ' on' : ''}`}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} of ${slides.length}`}
              aria-hidden={i === current ? undefined : 'true'}
              inert={i === current ? undefined : true}
            >
              <div className="pg-slide-copy">
                {slide.eyebrow && <span className="pg-hero-pill">{slide.eyebrow}</span>}
                <h2>{slide.title}</h2>
                {slide.subtitle && <p>{slide.subtitle}</p>}
                <Link href={slide.button_link} className="pg-hero-cta">
                  {slide.button_text} <span aria-hidden="true">→</span>
                </Link>
              </div>
              {tiles.length > 0 ? (
                <div className="pg-slide-art">
                  <span className="pg-blob" aria-hidden="true" />
                  <div
                    key={collageAt}
                    className={`pg-collage n${tiles.length}`}
                    onPointerEnter={() => holdCollage(true)}
                    onPointerLeave={() => holdCollage(false)}
                    onFocus={() => holdCollage(true)}
                    onBlur={(event) => {
                      if (!event.currentTarget.contains(event.relatedTarget))
                        holdCollage(false);
                    }}
                  >
                    {tiles.map(({ product, image }, t) => (
                      <Link
                        key={product.id}
                        href={productUrl(product)}
                        className={`pg-collage-tile t${t}`}
                      >
                        <img
                          src={image}
                          alt={product.name}
                          width="240"
                          height="240"
                          loading={i === 0 ? 'eager' : 'lazy'}
                        />
                      </Link>
                    ))}
                  </div>
                </div>
              ) : (
                <div
                  className="pg-slide-art"
                  aria-hidden={slide.image_alt ? undefined : 'true'}
                >
                  <span className="pg-blob" aria-hidden="true" />
                  <div className="pg-float f1">
                    <img
                      src={slide.image}
                      alt={slide.image_alt}
                      width="1536"
                      height="1024"
                      fetchPriority={i === 0 ? 'high' : 'auto'}
                      loading={i === 0 ? 'eager' : 'lazy'}
                    />
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
      {slides.length > 1 && (
        <>
          <button
            type="button"
            className="pg-hero-arrow prev"
            aria-label="Previous banner"
            onClick={() => choose(current - 1)}
          >
            ‹
          </button>
          <button
            type="button"
            className="pg-hero-arrow next"
            aria-label="Next banner"
            onClick={() => choose(current + 1)}
          >
            ›
          </button>
          {!reducedMotion && (
            <button
              type="button"
              className="pg-hero-play"
              aria-label={playing ? 'Pause slides' : 'Play slides'}
              onClick={() => setPlaying((value) => !value)}
            >
              <span aria-hidden="true">{playing ? '❚❚' : '▶'}</span>
            </button>
          )}
          <div className="pg-hero-dots">
            {slides.map((item, i) => (
              <button
                key={item.id ?? i}
                type="button"
                aria-label={`Show banner ${i + 1}: ${item.title}`}
                aria-current={current === i ? 'true' : undefined}
                onClick={() => choose(i)}
              />
            ))}
          </div>
          {!reducedMotion && (
            <div className="pg-hero-prog" aria-hidden="true">
              <i key={current} className={running ? 'run' : ''} />
            </div>
          )}
        </>
      )}
    </section>
  );
}
