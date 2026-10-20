import { cache } from 'react';

export const getPublicCategories = cache(async () => {
  const base = (
    process.env.NEXT_PUBLIC_API_BASE_URL ||
    'https://d2c-marketplace-api.onrender.com/api'
  ).replace(/\/$/, '');
  const response = await fetch(base + '/products/categories/', {
    cache: 'no-store',
    signal: AbortSignal.timeout(45000),
  });
  if (!response.ok)
    throw new Error('Categories are temporarily unavailable. Please try again.');
  const data = await response.json();
  return Array.isArray(data) ? data : data.results || [];
});
