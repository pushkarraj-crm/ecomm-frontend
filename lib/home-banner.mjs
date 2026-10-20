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

export function homepageSlides(content) {
  const slides = (Array.isArray(content?.hero_slides) ? content.hero_slides : [])
    .filter(
      (slide) =>
        slide &&
        typeof slide.title === 'string' &&
        typeof slide.image === 'string' &&
        /^(https?:\/\/|\/(?!\/))/.test(slide.image),
    )
    .slice(0, 12)
    .map((slide) => {
      let link = slide.button_link || '/shop/';
      try {
        const decoded = decodeURIComponent(link);
        if (!/^\/(?!\/)/.test(decoded) || /[\\\x00-\x1f]/.test(decoded))
          link = '/shop/';
      } catch {
        link = '/shop/';
      }
      return {
        ...slide,
        button_link: link,
        button_text: slide.button_text || 'Shop now',
        image_alt: slide.image_alt || slide.title,
      };
    });
  return slides.length ? slides : [defaultHero];
}
