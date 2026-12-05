import { expect, test } from '@playwright/test';

test('R-05 reader opens content, then loses it on changing persona', async ({page}) => {
  await page.goto('/');
  const persona = page.getByLabel('Demo access');
  const open = page.getByRole('button',{name:'Open Continuity planning guide'});
  const preview = page.getByRole('article');
  await open.click();
  await expect(page.getByRole('status')).toHaveText('Active subscription required');
  await persona.selectOption('demo-active');
  await open.click();
  await expect(preview).toContainText('quarterly tabletop');
  await persona.selectOption('demo-expired');
  await expect(preview).toBeEmpty();
  await open.click();
  await expect(page.getByRole('status')).toHaveText('Active subscription required');
  await expect(preview).toBeEmpty();
});

test('R-06 a late response cannot restore a prior persona’s preview', async ({page}) => {
  await page.goto('/');
  const persona = page.getByLabel('Demo access');
  const open = page.getByRole('button',{name:'Open Continuity planning guide'});
  let release!: () => void;
  const held = new Promise<void>(resolve => {release = resolve;});
  await page.route('**/api/research/subscriber-guide',async route => {
    await held;
    await route.fulfill({json:{body:'Synthetic subscriber content'}});
  });
  await persona.selectOption('demo-active');
  try {
    const request = page.waitForRequest('**/api/research/subscriber-guide');
    await open.click();
    await request;
    await persona.selectOption('demo-expired');
    const response = page.waitForResponse('**/api/research/subscriber-guide');
    release();
    await response;
    // Wait until the application has consumed the response body.
    await page.waitForFunction(() => performance.getEntriesByType('resource').some(
      entry => entry.name.endsWith('/api/research/subscriber-guide'),
    ));
    await expect(page.getByRole('article')).toBeEmpty();
    await expect(page.getByRole('status')).toBeEmpty();
  } finally {
    release();
  }
});
