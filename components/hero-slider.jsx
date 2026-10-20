'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { homepageSlides } from '@/lib/home-banner.mjs';
import { useResource } from './store-provider';

export default function HeroSlider() {
  const content = useResource('/products/store-content/', { public: true });
  const slides = homepageSlides(content.data);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [hovered, setHovered] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(true);
  const current = Math.min(index, slides.length - 1);
  const slide = slides[current];
  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReducedMotion(preference.matches);
    update();
    preference.addEventListener('change', update);
    return () => preference.removeEventListener('change', update);
  }, []);
  useEffect(() => {
    setIndex(0);
  }, [content.data]);
  useEffect(() => {
    if (!playing || hovered || reducedMotion || slides.length < 2) return;
    const timer = setInterval(() => {
      if (!document.hidden) setIndex((value) => (value + 1) % slides.length);
    }, 6500);
    return () => clearInterval(timer);
  }, [playing, hovered, reducedMotion, slides.length]);
  function choose(value) {
    setIndex((value + slides.length) % slides.length);
    setPlaying(false);
  }
  return (
    <section
      className="storefront-banner-slider storefront-container"
      aria-label="Featured collections"
      aria-roledescription="carousel"
      onPointerEnter={(event) => {
        if (event.pointerType === 'mouse') setHovered(true);
      }}
      onPointerLeave={() => setHovered(false)}
      onFocusCapture={(event) => {
        if (
          !event.currentTarget.contains(event.relatedTarget) &&
          !event.target.closest('.storefront-banner-play')
        )
          setPlaying(false);
      }}
    >
      <div aria-live={!playing || reducedMotion ? 'polite' : 'off'} aria-atomic="true">
        <div
          className="storefront-hero"
          role="group"
          aria-roledescription="slide"
          aria-label={`${current + 1} of ${slides.length}`}
          key={slide.id}
        >
          <div className="storefront-hero-copy">
            {slide.eyebrow && <p className="storefront-eyebrow">{slide.eyebrow}</p>}
            <h1>{slide.title}</h1>
            {slide.subtitle && <p>{slide.subtitle}</p>}
            <Link href={slide.button_link} className="storefront-primary-link">
              {slide.button_text} <span aria-hidden="true">→</span>
            </Link>
          </div>
          <img
            className="storefront-hero-image"
            src={slide.image}
            alt={slide.image_alt}
            width="1536"
            height="1024"
            fetchPriority={current === 0 ? 'high' : 'auto'}
          />
        </div>
      </div>
      {slides.length > 1 && (
        <div className="storefront-banner-controls">
          <button
            type="button"
            aria-label="Previous banner"
            onClick={() => choose(current - 1)}
          >
            ‹
          </button>
          <div className="storefront-banner-dots" aria-label="Choose a banner">
            {slides.map((item, itemIndex) => (
              <button
                key={item.id}
                type="button"
                aria-label={`Show banner ${itemIndex + 1}: ${item.title}`}
                aria-current={current === itemIndex ? 'true' : undefined}
                onClick={() => choose(itemIndex)}
              >
                <span />
              </button>
            ))}
          </div>
          <button
            type="button"
            aria-label="Next banner"
            onClick={() => choose(current + 1)}
          >
            ›
          </button>
          {!reducedMotion && (
            <button
              className="storefront-banner-play"
              type="button"
              aria-label={playing ? 'Pause banner rotation' : 'Start banner rotation'}
              onClick={() => setPlaying((value) => !value)}
            >
              {playing ? 'Pause' : 'Play'}
            </button>
          )}
        </div>
      )}
    </section>
  );
}
