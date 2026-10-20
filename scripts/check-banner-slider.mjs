import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const { chromium } = await import(
  process.env.PLAYWRIGHT_MODULE
    ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href
    : 'playwright'
);
const base = process.env.STOREFRONT_URL || 'http://127.0.0.1:3000';
const api = 'https://d2c-marketplace-api.onrender.com/api';
const output = join(tmpdir(), 'd2c-banner-qa');
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  if (process.env.STOREFRONT_LOCAL_PROXY === '1')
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
  await page.goto(base, { waitUntil: 'domcontentloaded' });
  const slider = page.getByRole('region', { name: 'Featured collections' });
  await page
    .getByRole('button', { name: 'Next banner', exact: true })
    .waitFor({ timeout: 60000 });
  const heading = slider.locator('h1');
  const first = await heading.innerText();
  await page
    .getByRole('button', { name: 'Pause banner rotation', exact: true })
    .click();
  await page.mouse.move(0, 950);
  assert.ok(
    await page
      .getByRole('button', { name: 'Start banner rotation', exact: true })
      .isVisible(),
  );
  await page.waitForTimeout(6800);
  assert.equal(await heading.innerText(), first, 'Pause must stop rotation');
  await page
    .getByRole('button', { name: 'Start banner rotation', exact: true })
    .click();
  await page.mouse.move(0, 950);
  await page.waitForTimeout(6800);
  assert.notEqual(await heading.innerText(), first, 'Play must advance the slide');
  await page.getByRole('button', { name: 'Previous banner', exact: true }).click();
  assert.equal(await heading.innerText(), first);
  await slider.locator('.storefront-banner-dots button').nth(1).click();
  assert.notEqual(await heading.innerText(), first);
  assert.equal(
    await slider.locator('.storefront-banner-dots [aria-current=true]').count(),
    1,
  );
  await page.waitForFunction(() =>
    [...document.querySelectorAll('.storefront-hero-image')].every(
      (image) => image.complete && image.naturalWidth > 0,
    ),
  );
  for (const width of [1440, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.waitForTimeout(200);
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth + 1,
      ),
      `Overflow at ${width}`,
    );
    await slider.screenshot({ path: join(output, `banner-${width}.png`) });
  }
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page
    .getByRole('button', { name: 'Next banner', exact: true })
    .waitFor({ timeout: 60000 });
  assert.equal(await page.locator('.storefront-banner-play').count(), 0);
  await page.getByRole('button', { name: 'Next banner', exact: true }).click();
  assert.equal(errors.length, 0, errors.join('\n'));
  console.log(
    'PASS: banner arrows, indicators, pause/play, reduced motion, images, and desktop/mobile overflow.',
  );
} finally {
  await browser.close();
}
