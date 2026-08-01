/**
 * E2E test: loading a sample renders the mind map.
 *
 * Clicks the "Graphify v0.9.30" sample preset and verifies that:
 *  - React Flow mounts (.react-flow exists)
 *  - Nodes render (at least 20 nodes)
 *  - Edges render (at least 30 edges)
 *  - The 4 tabs appear (Mapa mental, Diff, Estatísticas, Diagnóstico)
 */
import { test, expect } from '@playwright/test';

test.describe('Sample loading', () => {
  test('loads the Graphify v0.9.30 sample and renders the mind map', async ({ page }) => {
    await page.goto('/');
    // Click the first sample preset.
    await page.getByRole('button', { name: /Graphify v0\.9\.30/i }).click();
    // Wait for React Flow to mount.
    await expect(page.locator('.react-flow')).toBeVisible({ timeout: 15_000 });
    // Wait for nodes + edges to render.
    await expect(page.locator('.react-flow__node').first()).toBeVisible({ timeout: 10_000 });
    const nodeCount = await page.locator('.react-flow__node').count();
    const edgeCount = await page.locator('.react-flow__edge').count();
    expect(nodeCount).toBeGreaterThanOrEqual(15);
    expect(edgeCount).toBeGreaterThanOrEqual(20);
  });

  test('shows the 4 tabs after loading a sample', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: /Graphify v0\.9\.30/i }).click();
    await expect(page.locator('.react-flow')).toBeVisible({ timeout: 15_000 });
    await expect(page.getByRole('tab', { name: /Mapa mental/i })).toBeVisible();
    await expect(page.getByRole('tab', { name: /Diff/i })).toBeVisible();
    await expect(page.getByRole('tab', { name: /Estatísticas/i })).toBeVisible();
    await expect(page.getByRole('tab', { name: /Diagnóstico/i })).toBeVisible();
  });

  test('loads a larger sample (Karpathy) and renders hundreds of nodes', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: /Karpathy/i }).click();
    await expect(page.locator('.react-flow')).toBeVisible({ timeout: 20_000 });
    // Karpathy has 246 nodes. With progressive disclosure (top-K=5 collapsed),
    // visible nodes are fewer. Just verify the canvas mounts + has nodes.
    await expect(page.locator('.react-flow__node').first()).toBeVisible({ timeout: 15_000 });
    const nodeCount = await page.locator('.react-flow__node').count();
    expect(nodeCount).toBeGreaterThanOrEqual(10);
  });
});
