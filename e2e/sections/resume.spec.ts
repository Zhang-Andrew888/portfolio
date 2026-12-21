import { expect, test } from '@playwright/test';

test('/resume.pdf returns 404 from the built preview', async ({ request }) => {
  const response = await request.get('/resume.pdf');
  expect(response.status()).toBe(404);
});
