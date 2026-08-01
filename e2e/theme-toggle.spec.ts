/**
 * E2E test: theme toggle (light/dark).
 *
 * Verifies that clicking the "Modo escuro" button toggles the html class
 * to "dark" and back.
 */
import { test, expect } from '@playwright/test';

test.describe('Theme toggle', () => {
  test('toggles dark mode on and off', async ({ page }) => {
    await page.goto('/');
    // Initial state: light mode (no 'dark' class on <html>).
    await expect(page.locator('html')).not.toHaveClass(/\bdark\b/);
    // Click the theme toggle button.
    await page.getByRole('button', { name: /modo escuro/i }).click();
    // Now <html> should have 'dark' class.
    await expect(page.locator('html')).toHaveClass(/\bdark\b/);
    // Click again to toggle back to light.
    // The button label may change to "Modo claro" or similar.
    await page.getByRole('button', { name: /modo/i }).first().click();
    await expect(page.locator('html')).not.toHaveClass(/\bdark\b/);
  });
});
