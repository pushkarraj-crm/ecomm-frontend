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
  stepByItem = false,
}) {
  const track = useRef(null);
  const id = useId();
  // auto-scroll pauses while hovered, focused or touched (resumes 3s after the touch ends)
  const [interacting, setInteracting] = useState(false);
  const resume = useRef(null);
  useEffect(() => () => clearTimeout(resume.current), []);
  useEffect(() => {
    if (!autoPlayInterval || interacting) return;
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
  }, [autoPlayInterval, interacting]);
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
    const element = track.current;
    const gap = parseFloat(getComputedStyle(element).columnGap) || 0;
    const step = stepByItem
      ? (element.firstElementChild?.getBoundingClientRect().width || element.clientWidth) + gap
      : element.clientWidth * 0.8;
    element.scrollBy({
      left: direction * step,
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
      onPointerLeave={(event) => {
        if (event.pointerType === 'mouse') setInteracting(false);
      }}
      onPointerDown={(event) => {
        if (event.pointerType === 'mouse') return;
        clearTimeout(resume.current);
        setInteracting(true);
      }}
      onPointerUp={(event) => {
        if (event.pointerType === 'mouse') return;
        clearTimeout(resume.current);
        resume.current = setTimeout(() => setInteracting(false), 3000);
      }}
      onPointerCancel={(event) => {
        if (event.pointerType === 'mouse') return;
        clearTimeout(resume.current);
        resume.current = setTimeout(() => setInteracting(false), 3000);
      }}
      onFocusCapture={() => setInteracting(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setInteracting(false);
      }}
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
