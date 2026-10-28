export const defaultHero = {
  id: 'default',
  eyebrow: 'A little discovery. A lot to love.',
  title: 'Everyday finds.\nExtraordinary value.',
  subtitle: 'Style for you. Essentials for your home.\nSomething new for every day.',
  image: '/images/everyday-finds-hero.webp',
  image_alt:
    'Clothing, a woven bag, headphones and home essentials on lavender platforms',
  button_text: 'Shop now',
  button_link: '/shop/',
};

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

// Owner slides first (or the default), then live seller ads, always labelled sponsored.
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
  return [...(slides.length ? slides : [defaultHero]), ...sponsored];
}
