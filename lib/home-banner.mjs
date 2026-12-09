const validImage = (slide) =>
  slide &&
  typeof slide.title === 'string' &&
  typeof slide.image === 'string' &&
  /^(https?:\/\/|\/(?!\/))/.test(slide.image);

function safeSlide(slide) {
  let link = slide.button_link || '/shop/';
  try {
    const decoded = decodeURIComponent(link);
    if (!/^\/(?!\/)/.test(decoded) || /[\\\x00-\x1f]/.test(decoded)) link = '/shop/';
  } catch {
    link = '/shop/';
  }
  return {
    ...slide,
    button_link: link,
    button_text: slide.button_text || 'Shop now',
    image_alt: slide.image_alt || slide.title,
  };
}

const imageUrl = (url) =>
  typeof url === 'string' && /^(https?:\/\/|\/(?!\/))/.test(url) ? url : null;

export const fromPrice = (value) =>
  '₹' + Number(value).toLocaleString('en-IN', { maximumFractionDigits: 0 });

// A live category ("From ₹299") as a banner card; null when the data is unusable.
export function categoryCard(row) {
  const slug = typeof row?.slug === 'string' ? row.slug : '';
  if (!/^[a-z0-9-]+$/.test(slug) || !(Number(row.from_price) > 0)) return null;
  const photos = (Array.isArray(row.photos) ? row.photos : [])
    .map(imageUrl)
    .filter(Boolean);
  const count = Number(row.products) || 0;
  return {
    id: `cat-${row.id}`,
    category: true,
    eyebrow: row.tag || 'Top picks',
    title: String(row.name || ''),
    price: fromPrice(row.from_price),
    subtitle: [
      `${count.toLocaleString('en-IN')} ${count === 1 ? 'product' : 'products'}`,
      row.details,
    ]
      .filter(Boolean)
      .join(' · '),
    image: imageUrl(row.image) || photos[0] || null,
    photos: photos.length > 1 ? photos.slice(0, 3) : [],
    image_alt: '',
    button_text: 'Shop now',
    button_link: `/category/${slug}/`,
  };
}

// Owner slides first, then live category cards with sponsored ads mixed in after every
// two of them (ads always labelled).
export function homepageSlides(content) {
  const list = (key) => (Array.isArray(content?.[key]) ? content[key] : []);
  const slides = list('hero_slides').filter(validImage).slice(0, 12).map(safeSlide);
  const sponsored = list('sponsored_slides')
    .filter(
      (slide) =>
        validImage(slide) && Number.isSafeInteger(slide.ad_id) && slide.ad_id > 0,
    )
    .slice(0, 12)
    .map((slide) => ({ ...safeSlide(slide), sponsored: true }));
  const categories = list('category_highlights')
    .map(categoryCard)
    .filter(Boolean)
    .slice(0, 8);
  const mixed = [];
  categories.forEach((card, i) => {
    mixed.push(card);
    if (i % 2 === 1 && sponsored.length) mixed.push(sponsored.shift());
  });
  return [...slides, ...mixed, ...sponsored];
}
