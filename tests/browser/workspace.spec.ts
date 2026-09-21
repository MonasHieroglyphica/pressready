import { test, expect } from '@playwright/test';

test('sample workspace, contextual edits, persistence and local proofs', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');
  await page.getByRole('button', { name: 'Explore a sample book' }).click();
  await expect(page.getByRole('textbox', { name: 'Section title', exact: true })).toHaveValue('Public spaces');
  await expect(page.locator('.manuscript img')).toBeVisible();
  await expect(page.locator('.manuscript img')).toHaveJSProperty('complete', true);
  await page.screenshot({ path: 'test-results/workspace-desktop.png', fullPage: true });
  const bookId = await page.evaluate(() => sessionStorage.getItem('pressready-book'));
  expect(bookId).toBeTruthy();

  await page.getByRole('textbox', { name: 'Chapter text', exact: true }).press('Control+End');
  await page.getByRole('textbox', { name: 'Chapter text', exact: true }).press('Enter');
  await page.getByRole('textbox', { name: 'Chapter text', exact: true }).pressSequentially('We recieve visitors every day.');
  await page.getByRole('button', { name: 'Did you mean "receive"?' }).click();
  await page.getByRole('button', { name: 'Use receive', exact: true }).click();
  await expect(page.getByRole('textbox', { name: 'Chapter text', exact: true })).toContainText('We receive visitors every day.');
  await expect(page.locator('.save-state')).toContainText('All changes saved');
  await page.reload();
  await page.locator('.contents-row > button').filter({ hasText: 'Public spaces' }).click();
  await expect(page.getByRole('textbox', { name: 'Chapter text', exact: true })).toContainText('We receive visitors every day.');
  const saved = await (await page.request.get(`/api/books/${bookId}`)).json();
  expect(saved.sections.find((s: { title: string }) => s.title === 'Public spaces').html).toContain('data-credit=');

  await page.getByRole('button', { name: 'Choose editions' }).click();
  await page.getByRole('button', { name: 'Add edition', exact: true }).click();
  await page.getByRole('combobox', { name: 'Destination', exact: true }).selectOption('local');
  await page.getByRole('button', { name: 'Prepare proof', exact: true }).click();
  await expect(page.locator('iframe[title="Edition proof"]')).toBeVisible();
  await expect(page.locator('.checks-list')).not.toContainText('Rendering failed');
  await expect(page.locator('.check-error')).toHaveCount(0);
  await page.getByLabel('I have reviewed this proof and the checks.').check();
  await page.getByRole('button', { name: 'Approve this proof', exact: true }).click();
  await expect(page.getByRole('link', { name: 'Download approved proof' })).toBeVisible();
  const href = await page.getByRole('link', { name: 'Download approved proof' }).getAttribute('href');
  const pdf = await page.request.get(href!);
  expect(pdf.status()).toBe(200);
  expect((await pdf.body()).subarray(0, 5).toString()).toBe('%PDF-');

  await page.getByRole('combobox', { name: 'Edition', exact: true }).selectOption('ebook');
  await page.getByRole('button', { name: 'Prepare proof', exact: true }).click();
  await expect(page.locator('.checks-list')).toContainText('Independent EPUBCheck passed', { timeout: 45_000 });
  await expect(page.frameLocator('iframe[title="Edition proof"]').locator('body')).toContainText('Public spaces');
  await page.getByLabel('I have reviewed this proof and the checks.').check();
  await page.getByRole('button', { name: 'Approve this proof', exact: true }).click();
  await expect(page.getByRole('link', { name: 'Download approved proof' })).toBeVisible();
  const epubHref = await page.getByRole('link', { name: 'Download approved proof' }).getAttribute('href');
  const epub = await page.request.get(epubHref!);
  expect(epub.status()).toBe(200);
  expect((await epub.body()).subarray(0, 2).toString()).toBe('PK');
  await page.screenshot({ path: 'test-results/epub-proof-desktop.png', fullPage: true });
  expect(errors).toEqual([]);
});

test('multiple documents, direct editing, question answers, undo and desktop fit', async ({ page }) => {
  await page.goto('/');
  await page.locator('input[type="file"]').first().setInputFiles([
    { name: 'opening.txt', mimeType: 'text/plain', buffer: Buffer.from('CHAPTER 1\n\nThe first manuscript begins here.\n\nCHAPTER 2\n\nA second chapter follows.') },
    { name: 'closing.txt', mimeType: 'text/plain', buffer: Buffer.from('A different source document for the closing section.') },
  ]);
  await expect(page.locator('.contents-row')).toHaveCount(3);
  await page.getByRole('button', { name: 'What is the book title?' }).click();
  await page.getByRole('textbox', { name: 'Your answer', exact: true }).fill('The Collected Test');
  await page.getByRole('button', { name: 'Apply answer', exact: true }).click();
  await expect(page.locator('.book-breadcrumb')).toContainText('The Collected Test');
  await expect(page.locator('.save-state')).toContainText('All changes saved');
  await page.getByRole('button', { name: 'Undo last change', exact: true }).click();
  await expect(page.locator('.book-breadcrumb')).not.toContainText('The Collected Test');
  await page.setViewportSize({ width: 1280, height: 900 });
  const boxes = await page.locator('.contents-panel,.editor-workspace,.guide-panel').evaluateAll(elements => elements.map(e => { const r = e.getBoundingClientRect(); return { x: r.x, right: r.right, width: r.width }; }));
  expect(boxes[0].right).toBeLessThanOrEqual(boxes[1].x + 1);
  expect(boxes[1].right).toBeLessThanOrEqual(boxes[2].x + 1);
  expect(boxes[2].right).toBeLessThanOrEqual(1280);
  await page.screenshot({ path: 'test-results/workspace-compact-desktop.png', fullPage: true });
});

test('placing an illustration preserves its source and answers across reloads', async ({ page }) => {
  await page.goto('/');
  await page.locator('input[type="file"]').first().setInputFiles({ name: 'illustrated.txt', mimeType: 'text/plain', buffer: Buffer.from('A chapter to illustrate.') });
  await expect(page.locator('.contents-row')).toHaveCount(1);
  await page.getByRole('button', { name: 'Add image', exact: true }).click();
  await page.locator('input[type="file"]').nth(1).setInputFiles('client/public/sample-reading-room.png');
  await expect(page.locator('.manuscript img')).toBeVisible();
  await expect(page.locator('.contents-row')).toHaveCount(1);
  await page.getByRole('button', { name: 'How should this image be described?' }).click();
  await page.getByRole('textbox', { name: 'Your answer', exact: true }).fill('A fictional public reading room.');
  await page.getByRole('button', { name: 'Apply answer', exact: true }).click();
  await expect(page.locator('.save-state')).toContainText('All changes saved');
  await page.reload();
  await expect(page.locator('.manuscript img')).toHaveAttribute('alt', 'A fictional public reading room.');
  await expect(page.getByRole('button', { name: 'How should this image be described?' })).toHaveCount(0);
  await expect(page.locator('.questions-list')).not.toContainText('Review the source import');
  await page.getByRole('button', { name: 'Files', exact: true }).click();
  await expect(page.locator('.source-file')).toHaveCount(2);
  const original = await page.locator('.source-file').filter({ hasText: 'sample-reading-room.png' }).getByRole('link').getAttribute('href');
  const source = await page.request.get(original!);
  expect(source.status()).toBe(200);
  expect((await source.body()).subarray(1, 4).toString()).toBe('PNG');
});
