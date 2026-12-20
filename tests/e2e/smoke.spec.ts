import { expect, test } from '@playwright/test';

test.describe('College Entrance Planner', () => {
  test('requirements view loads with the doors-open summary', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle('College Entrance Planner');
    await expect(page.getByRole('heading', { name: 'Keep all doors open' })).toBeVisible();
    await expect(page.getByText('Math: ', { exact: false }).first()).toBeVisible();
  });

  test('toggling a college updates the URL', async ({ page }) => {
    await page.goto('/');
    await page.locator('md-filter-chip[data-college="nyu"]').click();
    await expect(page).toHaveURL(/[?&]c=/);
    await expect(page).not.toHaveURL(/nyu/);
    await page.reload();
    await expect(page.locator('md-filter-chip[data-college="nyu"]')).not.toHaveAttribute(
      'selected',
      '',
    );
  });

  test('drama lens adds its group and is shareable', async ({ page }) => {
    await page.goto('/?lens=drama');
    await expect(page.getByText('Drama lens').first()).toBeVisible();
    await expect(page.getByText('Audition / artistic review').first()).toBeVisible();
  });

  test('psychology lens via the segmented button', async ({ page }) => {
    await page.goto('/');
    await page.locator('button[data-lens="psychology"]').click();
    await expect(page).toHaveURL(/lens=psychology/);
    await expect(page.getByText('Psychology lens').first()).toBeVisible();
  });

  test('college detail page shows sources', async ({ page }) => {
    await page.goto('/#/college/umd');
    await expect(page.getByRole('heading', { name: /University of Maryland/ })).toBeVisible();
    await expect(page.getByRole('link', { name: /Source for testing/ })).toBeVisible();
  });

  test('timeline lists all four grades', async ({ page }) => {
    await page.goto('/#/timeline');
    for (const g of [9, 10, 11, 12]) {
      await expect(page.getByRole('heading', { name: `${g}th grade`, exact: true })).toBeVisible();
    }
  });

  test('timeline shows recommended courses by year and a shareable track', async ({ page }) => {
    await page.goto('/?lens=psychology#/timeline');
    await expect(page.getByRole('heading', { name: 'Recommended courses by year' })).toBeVisible();
    const plan = page.locator('cep-course-plan');
    await expect(plan.locator('tr[data-row="math"]')).toContainText('Algebra I');
    await expect(plan.locator('tr[data-row="social-studies"]')).toContainText('AP Psychology');
    await plan.locator('button[data-track="accelerated"]').click();
    await expect(page).toHaveURL(/track=accelerated/);
    await expect(plan.locator('tr[data-row="math"]')).toContainText('AP Calculus AB');
  });

  test('course sequences from her high school appear', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByText('At her high school').first()).toBeVisible();
  });

  test('dark mode applies dark tokens', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto('/');
    const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    const [r, g, b] = bg.match(/\d+/g)!.map(Number);
    expect(r + g + b).toBeLessThan(150);
  });
});
