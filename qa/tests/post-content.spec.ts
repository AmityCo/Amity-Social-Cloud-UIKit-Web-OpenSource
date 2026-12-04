import { expect, test } from '@playwright/test';
import { openHomeFeed } from './support';

test('post comment button reads "Comment"', { tag: '@PDT-7424' }, async ({ page }) => {
  await openHomeFeed(page);

  const feedButton = page.locator('[data-testid$="/comment_button"]').first();
  await expect.soft(feedButton).toHaveText('Comment');

  await page
    .locator('[data-testid^="social_home_page/"][data-testid$="/comment_count"]')
    .first()
    .click();
  const detailButton = page
    .locator('[data-testid^="post_detail_page/"][data-testid$="/comment_button"]')
    .first();
  await expect(detailButton).toHaveText('Comment');
  await page.waitForTimeout(1_500);
});
