'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { homepageSlides } from '@/lib/home-banner.mjs';
import { useResource } from './store-provider';

const TONES = ['blue', 'orange', 'navy'];
const DELAY = 5000;

export default function HeroSlider() {
  const content = useResource('/products/store-content/', { public: true });
  const slides = homepageSlides(content.data);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(true);
  const touch = useRef(null);
  const swiped = useRef(false);
  const current = Math.min(index, slides.length - 1);
  const running = playing && !hovered && !focused && !hidden && !reducedMotion && slides.length > 1;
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
    const timer = setTimeout(() => setIndex((value) => (value + 1) % slides.length), DELAY);
    return () => clearTimeout(timer);
  }, [running, current, slides.length]);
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
        {slides.map((slide, i) => (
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
            <div className="pg-slide-art" aria-hidden={slide.image_alt ? undefined : 'true'}>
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
          </div>
        ))}
      </div>
      {slides.length > 1 && (
        <>
          <button type="button" className="pg-hero-arrow prev" aria-label="Previous banner" onClick={() => choose(current - 1)}>
            ‹
          </button>
          <button type="button" className="pg-hero-arrow next" aria-label="Next banner" onClick={() => choose(current + 1)}>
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
