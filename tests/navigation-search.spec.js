import { expect, test } from '@playwright/test';

const i2c = '/posts/ic-fpga-ic笔面试之各种协议-code-i2c-code/';
const ahb = '/posts/ic-fpga-ic笔面试之各种协议-code-ahb-code/';
const repo = 'https://github.com/Zhengshi190724/shizgg-blog';

test('article contents navigate to real headings and preserve deep links', async ({ page }) => {
  await page.goto(i2c, { waitUntil: 'domcontentloaded' });
  const heading = page.getByRole('heading', { name: /^波形图/ });
  await expect(heading).toBeVisible();
  const mobileToc = page.locator('.toc-mobile');
  if (await mobileToc.isVisible()) await mobileToc.locator('summary').click();
  const link = page.getByRole('link', { name: '波形图', exact: true });
  const destination = new URL(await link.getAttribute('href'), page.url());
  expect(decodeURI(destination.pathname)).toBe(i2c);
  expect(decodeURIComponent(destination.hash.slice(1))).toBe(await heading.getAttribute('id'));
  await link.click();
  await expect(heading).toBeInViewport();
  await expect(page.locator('.toc-desktop .is-active')).toHaveText('波形图');
  await expect(mobileToc).not.toHaveAttribute('open', '');
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(heading).toBeInViewport();
  await page.goto('/archive/', { waitUntil: 'domcontentloaded' });
  await page.goto(i2c + '#实现方法', { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('heading', { name: /^实现方法/ })).toBeInViewport();
});

test('a new article starts at the top and Back restores the list position', async ({ page }) => {
  await page.goto('/posts/', { waitUntil: 'domcontentloaded' });
  const card = page.locator(`.post-card-link[href="${ahb}"]`);
  await card.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await expect(card).toBeInViewport();
  const start = await page.evaluate(() => scrollY);
  expect(start).toBeGreaterThan(500);
  await card.click();
  await expect(page.locator('.post-body pre').first()).toBeVisible();
  await expect(page.locator('.post-title')).toBeInViewport();
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
  await page.goBack();
  await expect(card).toBeInViewport();
  await expect.poll(() => page.evaluate(() => scrollY)).toBeCloseTo(start, -1);
});

test('archive navigation scrolls to tags after the lazy route renders', async ({ page }) => {
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.header-search')).toBeVisible();
  const menu = page.getByRole('button', { name: '打开菜单' });
  if (await menu.isVisible()) await menu.click();
  else await page.locator('.header-nav').getByRole('link', { name: '归档', exact: true }).hover();
  await page.getByRole('link', { name: '按标签', exact: true }).click();
  await expect(page.locator('#tags h2')).toBeInViewport();
  await page.goto('/about/#contact', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('#contact h2')).toBeInViewport();
});

test('search keeps code identifiers, expands all matches and opens a selection', async ({ page }) => {
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: '搜索文章' }).click();
  const input = page.locator('#site-search');
  const matches = page.locator('.search-results a');
  await input.fill('I2C_SCL');
  await expect(matches.first()).toHaveAttribute('href', i2c);
  await input.fill('SystemVerilog');
  const expand = page.getByRole('button', { name: '查看全部', exact: true });
  await expect(expand).toBeVisible();
  await expect(matches).toHaveCount(8);
  await expand.click();
  const total = await matches.count();
  expect(total).toBeGreaterThan(8);
  await expect(page.locator('.search-dialog__status')).toContainText(total + ' 条结果');
  await input.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await expect(matches.nth(1)).toBeFocused();
  await input.fill('i2c_scl');
  await input.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(page.locator('.post-title')).toHaveText('I2C_code');
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('repository links and protocol metadata match their destinations', async ({ page }) => {
  await page.goto('/about/', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('footer.footer a[href*="github.com"]')).toHaveAttribute('href', repo);
  await expect(page.getByRole('link', { name: 'GitHub Issues' })).toHaveAttribute('href', repo + '/issues');
  await page.goto(i2c, { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.post-title')).toHaveText('I2C_code');
  await page.goto(ahb, { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.post-tags a')).toHaveAttribute('href', '/tags/AHB/');
});
