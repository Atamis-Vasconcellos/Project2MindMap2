/**
 * E2E test: landing page loads with all expected elements.
 *
 * Verifies that the Project2MindMap2 landing page renders the header,
 * feature cards, auto-generate card, import dropzone, GitHub search,
 * and the 4 sample presets.
 */
import { test, expect } from '@playwright/test';

test.describe('Landing page', () => {
  test('renders the header with brand and theme toggle', async ({ page }) => {
    await page.goto('/');
    // Use the header span specifically (the brand in the header).
    await expect(page.locator('header').getByText('Project2MindMap').first()).toBeVisible();
    await expect(page.getByRole('button', { name: /modo escuro/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /configurações/i })).toBeVisible();
  });

  test('renders the 4 feature cards', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByText('Árvore editável')).toBeVisible();
    await expect(page.getByText('Resumos leigos')).toBeVisible();
    await expect(page.getByText('RAG sem alucinar')).toBeVisible();
    // The Export card has text 'JSON/OPML/SVG/PNG' nearby — use that as anchor.
    await expect(page.getByText('JSON/OPML/SVG/PNG')).toBeVisible();
  });

  test('renders the auto-generate card with URL input + presets', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByPlaceholder(/github\.com\/owner\/repo/i)).toHaveCount(2); // auto-gen + github search
    await expect(page.getByRole('button', { name: /pallets\/click/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /octocat\/hello-world/i })).toBeVisible();
  });

  test('renders the 4 sample presets', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('button', { name: /Graphify v0\.9\.30/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /Mixed corpus/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /httpx/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /Karpathy/i })).toBeVisible();
  });

  test('renders the import dropzone', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByText(/Arraste a pasta graphify-out/i)).toBeVisible();
  });
});
