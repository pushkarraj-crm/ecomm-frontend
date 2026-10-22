import { parseProductPath } from './product-url.mjs';
import fs from 'node:fs/promises';
import path from 'node:path';
// generated/ only changes with a rebuild, so one read per server process is enough.
let cachedRoutes;
export function routes() {
  cachedRoutes ??= fs
    .readFile(path.join(process.cwd(), 'generated/routes.json'), 'utf8')
    .then(JSON.parse)
    .catch((error) => {
      cachedRoutes = undefined;
      throw error;
    });
  return cachedRoutes;
}
export async function getTemplate(slug = '') {
  if (slug === 'checkout') slug = 'checkout-delivery-step-one';
  const productPath = parseProductPath(slug);
  if (productPath) {
    const template = await getTemplate('product-single-default');
    return { ...template, productId: productPath.id, productSlug: productPath.slug };
  }
  const row = (await routes()).find((item) => item.slug === slug);
  if (!row) return null;
  return JSON.parse(
    await fs.readFile(path.join(process.cwd(), 'generated', row.file), 'utf8'),
  );
}
