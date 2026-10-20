import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// Uses an isolated Playwright installation; it does not add a runtime dependency.
// PLAYWRIGHT_MODULE may point to its index.mjs. Only public catalog GETs are proxied.
const { chromium } = await import(
  process.env.PLAYWRIGHT_MODULE
    ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href
    : 'playwright'
);
const base = process.env.STOREFRONT_URL || 'http://127.0.0.1:3000';
const api = 'https://d2c-marketplace-api.onrender.com/api';
const output = process.env.STOREFRONT_QA_DIR || join(tmpdir(), 'd2c-storefront-qa');
const browser = await chromium.launch({ channel: 'msedge', headless: true });
await mkdir(output, { recursive: true });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  if (process.env.STOREFRONT_LOCAL_PROXY === '1') {
    await page.route(`${api}/products/**`, async (route) => {
      assert.equal(route.request().method(), 'GET');
      const response = await page.request.get(route.request().url(), {
        timeout: 60000,
      });
      assert.equal(response.status(), 200);
      await route.fulfill({
        response,
        headers: {
          ...response.headers(),
          'access-control-allow-origin': new URL(base).origin,
        },
      });
    });
  }
  await page.goto(base, { waitUntil: 'domcontentloaded' });
  await page.locator('.storefront-category').first().waitFor({ timeout: 60000 });
  await page.locator('.store-product').first().waitFor({ timeout: 60000 });
  const productLinks = await page
    .locator('.store-product-body h3 a')
    .evaluateAll((nodes) => nodes.map((n) => n.href));
  assert.equal(
    new Set(productLinks).size,
    productLinks.length,
    'Homepage must not repeat products',
  );
  assert.ok((await page.locator('.storefront-category').count()) > 7);
  assert.equal(
    await page
      .locator('.market-discovery-grid, .market-edit-banner, .market-product-rail')
      .count(),
    0,
  );
  assert.ok(await page.locator('.market-wordmark strong').isVisible());
  const cta = await page.locator('.storefront-primary-link').evaluate((e) => ({
    color: getComputedStyle(e).color,
    background: getComputedStyle(e).backgroundColor,
  }));
  assert.deepEqual(cta, {
    color: 'rgb(255, 255, 255)',
    background: 'rgb(107, 38, 125)',
  });
  assert.equal(
    await page.locator('.market-seller-login').getAttribute('target'),
    '_blank',
  );
  const popupPromise = page.waitForEvent('popup');
  await page.locator('.market-seller-login').click();
  const popup = await popupPromise;
  await popup.waitForURL('https://d2c-seller-dashboard.vercel.app/login**');
  await popup.close();
  assert.equal(new URL(page.url()).origin, new URL(base).origin);
  const wish = page.locator('.store-product-wish').first();
  await wish.click();
  assert.equal(await wish.getAttribute('aria-pressed'), 'true');
  await wish.click();
  assert.equal(await wish.getAttribute('aria-pressed'), 'false');
  const categoryTrack = page.locator('.storefront-category-track');
  await page.getByRole('button', { name: 'Next categories', exact: true }).click();
  await page.waitForFunction(
    () => document.querySelector('.storefront-category-track').scrollLeft > 100,
  );
  await categoryTrack.evaluate((e) => e.scrollTo({ left: 0, behavior: 'instant' }));
  await page.evaluate(() => scrollTo(0, 0));
  for (const width of [1440, 1024, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.waitForTimeout(250);
    const issues = await page.evaluate(() => ({
      horizontal: document.documentElement.scrollWidth > innerWidth,
      vertical: [...document.querySelectorAll('main *')]
        .filter(
          (e) =>
            e.scrollHeight > e.clientHeight + 5 &&
            ['auto', 'scroll'].includes(getComputedStyle(e).overflowY),
        )
        .map((e) => e.className),
      fit: [...document.querySelectorAll('.store-product-media img')].every(
        (e) => getComputedStyle(e).objectFit === 'contain',
      ),
    }));
    assert.deepEqual(
      issues,
      { horizontal: false, vertical: [], fit: true },
      `Layout at ${width}px`,
    );
    await page.screenshot({ path: `${output}/home-${width}.png`, fullPage: true });
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page
    .locator('.market-mega-tabs')
    .evaluate((e) => e.scrollTo({ left: 0, behavior: 'instant' }));
  await page.waitForFunction(
    () => document.querySelector('.market-mega-tabs').scrollLeft < 2,
  );
  await page
    .getByRole('button', { name: 'Next navigation categories', exact: true })
    .click();
  await page.waitForFunction(
    () => document.querySelector('.market-mega-tabs').scrollLeft > 100,
  );
  await page
    .locator('.market-mega-tabs')
    .evaluate((e) => e.scrollTo({ left: 0, behavior: 'instant' }));
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.getByRole('button', { name: 'Women Ethnic', exact: true }).click();
  await page.locator('#market-category-panel').waitFor();
  const panel = await page.locator('#market-category-panel').boundingBox();
  assert.ok(panel.y + panel.height <= 1000);
  await page.mouse.move(5, 990);
  await page.locator('#market-category-panel').waitFor({ state: 'hidden' });
  await page.getByRole('button', { name: 'Switch to dark theme' }).click();
  assert.equal(await page.locator('html').getAttribute('data-theme'), 'dark');
  await page.waitForTimeout(800);
  assert.equal(
    await page
      .locator('.store-product-body h3 a')
      .first()
      .evaluate((e) => getComputedStyle(e).color),
    'rgb(242, 237, 245)',
  );
  await page.screenshot({ path: `${output}/home-dark.png`, fullPage: true });
  assert.deepEqual(errors, [], 'No client runtime errors');
  console.log(
    'PASS: live catalog, unique products, category sliding, navigation arrows, viewport fit at 5 sizes, wishlist, new-tab seller login and dark theme.',
  );
} finally {
  await browser.close();
}
