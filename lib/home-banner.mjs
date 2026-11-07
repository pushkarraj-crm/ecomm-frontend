export const defaultHero = {
  id: 'default',
  eyebrow: 'A little discovery. A lot to love.',
  title: 'Everyday finds.\nExtraordinary value.',
  subtitle: 'Style for you. Essentials for your home.',
  image: '/images/everyday-finds-hero.webp',
  image_alt:
    'Clothing, a woven bag, headphones and home essentials on lavender platforms',
  button_text: 'Shop now',
  button_link: '/shop/',
};

// Shown when the owner has not added any homepage banners yet. The `collage` card
// shows real product photos instead of `image` when products exist.
export const defaultBanners = [
  defaultHero,
  {
    id: 'default-new',
    collage: true,
    eyebrow: 'Just landed',
    title: 'New arrivals\nevery day',
    subtitle: 'Fresh picks from sellers across India.',
    image: '/images/everyday-finds-hero.webp',
    image_alt: 'Newly added products',
    button_text: 'Explore new',
    button_link: '/shop/?sort=newest',
  },
  {
    id: 'default-home',
    eyebrow: 'Home & kitchen',
    title: 'Make home\nyours',
    subtitle: 'Décor, storage and kitchen essentials.',
    image: '/images/home-essentials-hero.webp',
    image_alt: 'Home and kitchen essentials',
    button_text: 'Shop home',
    button_link: '/shop/',
  },
];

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
// two of them (ads always labelled). With no owner slides and no categories: the defaults.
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
  const base = slides.length || categories.length ? slides : defaultBanners;
  return [...base, ...mixed, ...sponsored];
}
