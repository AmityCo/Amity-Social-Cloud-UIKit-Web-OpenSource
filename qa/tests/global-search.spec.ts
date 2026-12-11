import { expect, test } from '@playwright/test';
import { openHomeFeed } from './support';

const TITLE = 'Alaska Glacier Tour';
const BODY = 'Sunny morning out on the deck';

test('post search returns a post matched by its title', { tag: '@PDT-7981' }, async ({ page }) => {
  await page.route('**/api/v1/semantic-search/posts**', async (route) => {
    const url = new URL(route.request().url());
    url.searchParams.set('query', 'test');
    const response = await route.fetch({ url: url.toString() });
    const json = await response.json();
    const post = json.posts.find((p: { dataType: string }) => p.dataType === 'text');
    post.data = { ...post.data, title: TITLE, text: BODY };
    await route.fulfill({
      response,
      json: {
        ...json,
        posts: [post],
        searchResult: json.searchResult.filter((r: { postId: string }) => r.postId === post.postId),
        paging: {},
      },
    });
  });

  await openHomeFeed(page);
  await page.getByRole('textbox', { name: 'Search' }).first().fill(TITLE);
  await page.getByRole('tab', { name: 'Posts' }).click();

  await expect(page.getByText(BODY)).toBeVisible({ timeout: 15_000 });
  await page.waitForTimeout(1_500);
});
