import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
const { chromium } = await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href);
const base = process.env.STOREFRONT_URL || 'http://127.0.0.1:3000';
const api = 'https://d2c-marketplace-api.onrender.com/api';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const output = join(tmpdir(), 'd2c-category-qa');
await mkdir(output, { recursive: true });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  if (process.env.STOREFRONT_LOCAL_PROXY === '1')
    await page.route(api + '/products/**', async (route) => {
      const response = await page.request.get(route.request().url(), {
        timeout: 60000,
      });
      await route.fulfill({
        response,
        headers: {
          ...response.headers(),
          'access-control-allow-origin': new URL(base).origin,
        },
      });
    });
  const legacy = await page.request.head(base + '/shop/?category=1112&sort=price_asc', {
    maxRedirects: 0,
    timeout: 65000,
  });
  assert.equal(legacy.status(), 308);
  assert.equal(legacy.headers().location, '/category/all-sarees/?sort=price_asc');
  await page.goto(base + '/shop/?category=1112&sort=price_asc', {
    waitUntil: 'domcontentloaded',
    timeout: 65000,
  });
  await page.waitForURL('**/category/all-sarees/?sort=price_asc');
  await page.locator('#catalog-category-1112').waitFor({ timeout: 60000 });
  assert.ok(await page.locator('#catalog-category-1112').isChecked());
  assert.equal(
    await page.locator('link[rel=canonical]').getAttribute('href'),
    'https://d2c-storefront.vercel.app/category/all-sarees/',
  );
  await page
    .getByRole('combobox', { name: 'Sort products' })
    .selectOption('price_desc');
  await page.waitForURL('**/category/all-sarees/?sort=price_desc');
  assert.ok(await page.locator('#catalog-category-1112').isChecked());
  const panel = page.locator('.market-category-filter-scroll');
  await panel.scrollIntoViewIfNeeded();
  assert.equal(
    await panel.evaluate((node) => getComputedStyle(node).overscrollBehaviorY),
    'auto',
  );
  await panel.evaluate((node) => (node.scrollTop = node.scrollHeight));
  let box = await panel.boundingBox();
  await page.mouse.move(box.x + box.width / 2, Math.min(box.y + box.height / 2, 850));
  const before = await page.evaluate(() => window.scrollY);
  await page.mouse.wheel(0, 450);
  await page.waitForTimeout(700);
  assert.ok(
    (await page.evaluate(() => window.scrollY)) > before,
    'Page must scroll down with pointer still over category panel at its lower boundary',
  );
  await panel.scrollIntoViewIfNeeded();
  await panel.evaluate((node) => (node.scrollTop = 0));
  box = await panel.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  const upper = await page.evaluate(() => window.scrollY);
  assert.ok(upper > 0);
  await page.mouse.wheel(0, -400);
  await page.waitForTimeout(700);
  assert.ok(
    (await page.evaluate(() => window.scrollY)) < upper,
    'Page must scroll up at category upper boundary',
  );
  const label = page.locator('label[for=catalog-category-1112]');
  assert.equal(
    await label.evaluate((node) => getComputedStyle(node, '::before').display),
    'none',
  );
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 });
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth + 1,
      ),
    );
    await page.screenshot({
      path: join(output, `category-${width}.png`),
      fullPage: true,
    });
  }
  const missing = await page.request.get(base + '/category/not-a-real-category/');
  assert.equal(missing.status(), 404);
  assert.equal(errors.length, 0, errors.join('\n'));
  console.log(
    'PASS: permanent legacy redirect, readable canonical URL, preserved sorting/selection, boundary scroll chaining, single checkbox decoration, responsive layout and unknown-category 404.',
  );
} finally {
  await browser.close();
}
