const paths = {
  whatsapp: 'M20.8 12a8.8 8.8 0 0 1-13 7.7L3 21l1.3-4.7A8.8 8.8 0 1 1 20.8 12Z M8.5 7.8c-.9 0-1.2.8-1.2 1.6 0 3 3.8 6.8 6.9 6.8.8 0 1.5-.4 1.5-1.2l-2.2-1.2-.9.9c-1.4-.6-2.6-1.8-3.2-3.2l.8-.9Z',
  plus: 'M12 5v14M5 12h14',
  check: 'm5 12 4 4L19 6',
  returns: 'M9 4 4 9l5 5 M4 9h10a6 6 0 0 1 0 12h-3',
  cart: 'M2 3h3l3 13h11l3-10H6 M10 21h.01 M18 21h.01',
  search: 'm21 21-5-5 M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0',
  user: 'M20 21v-2a7 7 0 0 0-14 0v2 M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
  bag: 'M4 7h16l1 14H3Z M8 7V5a4 4 0 0 1 8 0v2',
  heart:
    'M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z',
  pin: 'M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z M15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  lock: 'M5 10h14v11H5Z M8 10V7a4 4 0 0 1 8 0v3 M12 15v2',
  card: 'M3 5h18v14H3Z M3 10h18 M7 15h3',
  star: 'm12 2 3 6.5 7 1-5 5 1.2 7-6.2-3.3-6.2 3.3 1.2-7-5-5 7-1Z',
  document: 'M5 3h10l4 4v14H5Z M9 11h6 M9 15h5',
  ticket: 'M2 5h20v5a2 2 0 0 0 0 4v5H2v-5a2 2 0 0 0 0-4Z M9 15l6-6 M9 9h.1 M15 15h.1',
  mic: 'M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0Z M5 10v1a7 7 0 0 0 14 0v-1 M12 18v4',
  scan: 'M3 8V5q0-2 2-2h3 M16 3h3q2 0 2 2v3 M21 16v3q0 2-2 2h-3 M8 21H5q-2 0-2-2v-3 M7 7h3v3H7Z M14 7h3v3h-3Z M7 14h3v3H7Z M14 14h1v1h2v2',
  grid: 'M3 3h7v7H3Z M14 3h7v7h-7Z M3 14h7v7H3Z M14 14h7v7h-7Z',
  layers: 'm12 3 10 5-10 5L2 8Z M2 12l10 5 10-5 M2 16l10 5 10-5',
  store: 'M3 10h18l-2-7H5Z M4 10v11h16V10 M9 21v-7h6v7',
  shirt: 'm8 3-6 3 3 5 3-2v12h8V9l3 2 3-5-6-3a4 4 0 0 1-8 0Z',
  headphones: 'M3 14v-2a9 9 0 0 1 18 0v2 M3 13h4v8H3Z M17 13h4v8h-4Z',
  sparkles: 'm12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5Z',
  home: 'm3 10 9-7 9 7 M5 9v12h14V9 M9 21v-7h6v7',
  arrow: 'M4 12h16 m-6-6 6 6-6 6',
};
export default function MarketIcon({ name, size = 22 }) {
  return (
    <svg
      className="market-icon"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={paths[name] || paths.layers} />
    </svg>
  );
}
