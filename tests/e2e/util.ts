import { expect, type Page } from '@playwright/test';

export async function fresh(page: Page) {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await expect(page.getByTestId('panel-subject')).toBeVisible();
}

export async function tab(page: Page, id: string) {
  await page.getByTestId(`tab-${id}`).click();
  await expect(page.getByTestId(`panel-${id}`)).toBeVisible();
}

export async function livePrompt(page: Page) {
  return (await page.getByTestId('live-prompt').textContent()) || '';
}

export async function finalPrompt(page: Page) {
  await tab(page, 'final');
  const box = page.getByTestId('final-prompt');
  return (await box.count()) ? await box.inputValue() : '';
}

/** Visual content of every card thumbnail on the page with the per-thumbnail id namespace removed. */
export async function thumbSignatures(page: Page, testid = 'card') {
  return page.$$eval(`[data-testid="${testid}"] .thumb-svg`, (els) =>
    els.map((e) => e.innerHTML.replace(/data-k="[^"]*"/, '').replace(/(id="|url\(#|href="#)[a-z0-9]+-/gi, '$1')),
  );
}
