/**
 * E2E test: tab switching and stats rendering.
 *
 * Loads a sample, switches to each tab, and verifies the content.
 */
import { test, expect } from '@playwright/test';

test.describe('Tab navigation', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: /Graphify v0\.9\.30/i }).click();
    await expect(page.locator('.react-flow')).toBeVisible({ timeout: 15_000 });
  });

  test('switches to the Estatísticas tab and renders charts', async ({ page }) => {
    await page.getByRole('tab', { name: /Estatísticas/i }).click();
    // Wait for recharts to render.
    await expect(page.locator('.recharts-surface').first()).toBeVisible({ timeout: 10_000 });
    const chartCount = await page.locator('.recharts-surface').count();
    expect(chartCount).toBeGreaterThanOrEqual(1);
  });

  test('switches to the Diagnóstico tab and renders parse info', async ({ page }) => {
    await page.getByRole('tab', { name: /Diagnóstico/i }).click();
    // The diagnostics panel shows graph stats (node count, edge count, etc.)
    await expect(page.getByText(/nós|nodes/i).first()).toBeVisible({ timeout: 5_000 });
  });

  test('switches to the Diff tab (empty by default)', async ({ page }) => {
    await page.getByRole('tab', { name: /Diff/i }).click();
    // The Diff tabpanel should be visible.
    await expect(page.getByRole('tabpanel', { name: /^Diff$/ })).toBeVisible();
  });

  test('returns to Mapa mental tab', async ({ page }) => {
    await page.getByRole('tab', { name: /Estatísticas/i }).click();
    await page.getByRole('tab', { name: /Mapa mental/i }).click();
    await expect(page.locator('.react-flow')).toBeVisible({ timeout: 5_000 });
  });
});
