import { test, expect } from "@playwright/test";
const routes = ["/", "/works/", "/studio/", "/process/", "/contact/", ...["night-flight","through-the-thorn","still-blooming","inner-orbit","oni-flame"].map(slug => "/works/" + slug + "/")];
for (const route of routes) {
  test("route " + route, async ({ page }) => {
    const response = await page.goto(route);
    expect(response?.ok()).toBeTruthy();
    await expect(page.locator("main h1")).toHaveCount(1);
    await expect(page.locator("header.top")).toBeVisible();
    await expect(page.locator("footer.site-footer")).toBeVisible();
    await expect(page.locator("html")).not.toHaveClass(/loading/);
    const horizontalOverflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(horizontalOverflow).toBeLessThanOrEqual(1);
  });
}
for (const route of ["/","/works/"]) {
  test("project preview slider " + route, async ({ page }) => {
    await page.goto(route);
    await expect.poll(() => page.evaluate(() => Boolean((window as Window & { SOULMARKS_MEDIA?: unknown }).SOULMARKS_MEDIA))).toBe(true);
    await page.waitForFunction(() => Array.from(document.scripts).some(s => s.src.includes("/assets/site.js")));
    await page.locator('button.tile[data-slug="oni-flame"]').click();
    await expect(page.locator("#detail")).toBeVisible();
    await expect(page.locator("#previewCount")).toContainText("1 / 3");
    await page.locator("#previewNext").click();
    await expect(page.locator("#previewCount")).toContainText("2 / 3");
    await page.locator("#projectDetail").click();
    await expect(page).toHaveURL(/\/works\/oni-flame\/$/);
  });
}
test("consultation prepares an enquiry", async ({ page }) => {
  await page.goto("/contact/#book");
  await page.locator('input[name="name"]').fill("Test Visitor");
  await page.locator('textarea[name="idea"]').fill("Small linework design");
  await page.locator("#enquiry button[type=submit]").click();
  await expect(page.locator("#sendWhatsApp")).toHaveAttribute("href", /wa\.me.*Test%20Visitor/);
});
test("legacy booking redirect", async ({page}) => {
  await page.goto("/book/");
  await expect(page).toHaveURL(/\/contact\/$/);
});
