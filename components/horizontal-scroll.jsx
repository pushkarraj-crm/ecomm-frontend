'use client';
import { useCallback, useId, useLayoutEffect, useRef, useState } from 'react';

export default function HorizontalScroll({
  children,
  label,
  trackClassName = '',
  className = '',
}) {
  const track = useRef(null);
  const id = useId();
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
      className={`store-scroll ${className} ${edges.start ? 'can-scroll-back' : ''} ${edges.end ? 'can-scroll-forward' : ''}`}
    >
      <div
        id={id}
        ref={track}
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
