'use client';
import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';

export default function HorizontalScroll({
  children,
  label,
  trackClassName = '',
  className = '',
  autoPlayInterval = 0,
}) {
  const track = useRef(null);
  const id = useId();
  const [playing, setPlaying] = useState(true);
  const [interacting, setInteracting] = useState(false);
  useEffect(() => {
    if (!autoPlayInterval || !playing || interacting) return;
    const timer = setInterval(() => {
      const element = track.current;
      if (
        !element ||
        document.hidden ||
        window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
        element.scrollWidth <= element.clientWidth
      )
        return;
      const gap = parseFloat(getComputedStyle(element).columnGap) || 0;
      const step =
        (element.firstElementChild?.getBoundingClientRect().width ||
          element.clientWidth) + gap;
      const end = element.scrollWidth - element.clientWidth;
      element.scrollTo({
        left:
          element.scrollLeft >= end - 2 ? 0 : Math.min(element.scrollLeft + step, end),
        behavior: 'smooth',
      });
    }, autoPlayInterval);
    return () => clearInterval(timer);
  }, [autoPlayInterval, playing, interacting]);
  const [edges, setEdges] = useState({ start: false, end: false });
  const measure = useCallback(() => {
    const element = track.current;
    if (!element) return;
    const start = element.scrollLeft > 2;
    const end = element.scrollWidth - element.clientWidth - element.scrollLeft > 2;
    setEdges((current) =>
      current.start === start && current.end === end ? current : { start, end },
    );
  }, []);
  useLayoutEffect(() => {
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(track.current);
    for (const child of track.current.children) observer.observe(child);
    return () => observer.disconnect();
  }, [children, measure]);
  function slide(direction) {
    track.current.scrollBy({
      left: direction * track.current.clientWidth * 0.8,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'instant'
        : 'smooth',
    });
  }
  return (
    <div
      onPointerEnter={(event) => {
        if (event.pointerType === 'mouse') setInteracting(true);
      }}
      onPointerLeave={() => setInteracting(false)}
      onFocusCapture={() => setInteracting(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setInteracting(false);
      }}
      className={`store-scroll ${className} ${edges.start ? 'can-scroll-back' : ''} ${edges.end ? 'can-scroll-forward' : ''}`}
    >
      {autoPlayInterval > 0 && (
        <button
          type="button"
          className="store-scroll-playback"
          aria-label={playing ? 'Pause category slider' : 'Play category slider'}
          onClick={() => setPlaying((value) => !value)}
        >
          {playing ? 'Ⅱ Pause' : '▶ Play'}
        </button>
      )}
      <div
        id={id}
        ref={track}
        onPointerEnter={(event) => {
          if (event.pointerType === 'mouse') setInteracting(true);
        }}
        onPointerLeave={() => setInteracting(false)}
        onFocusCapture={() => setInteracting(true)}
        onBlurCapture={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setInteracting(false);
        }}
        className={`store-scroll-track ${trackClassName}`}
        onScroll={measure}
      >
        {children}
      </div>
      <button
        className="store-scroll-arrow is-back"
        type="button"
        aria-label={`Previous ${label}`}
        aria-controls={id}
        disabled={!edges.start}
        onClick={() => slide(-1)}
      >
        ‹
      </button>
      <button
        className="store-scroll-arrow is-forward"
        type="button"
        aria-label={`Next ${label}`}
        aria-controls={id}
        disabled={!edges.end}
        onClick={() => slide(1)}
      >
        ›
      </button>
    </div>
  );
}
