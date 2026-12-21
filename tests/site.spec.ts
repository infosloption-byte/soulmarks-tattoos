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
    await expect(page.locator("html")).toHaveAttribute("data-soulmarks-ready", "true");
    await page.locator('button.tile[data-slug="oni-flame"]').click();
    await expect(page.locator("#detail")).toBeVisible();
    await expect(page.locator("#previewCount")).toContainText("1 / 3");
    await page.getByRole("button", {name:"Pause media"}).click();
    await page.locator("#previewNext").click();
    await expect(page.locator("#previewCount")).toContainText("2 / 3");
    await page.locator("#projectDetail").click();
    await expect(page).toHaveURL(/\/works\/oni-flame\/$/);
  });
}
test("homepage landscape reel defers loading and plays", async ({ page }) => {
  const videoRequests: string[] = [];
  page.on("request", request => {
    if (new URL(request.url()).pathname === "/media/homepage-video-v2.mp4") videoRequests.push(request.url());
  });
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-soulmarks-ready", "true");
  const video = page.locator("#studioReel");
  await expect(video).toHaveAttribute("preload", "none");
  await expect(video.locator("source")).toHaveAttribute("src", "/media/homepage-video-v2.mp4");
  await expect(video.locator("track[kind=captions]")).toHaveAttribute("src","/media/homepage-video-v2.en.vtt");
  expect(videoRequests).toHaveLength(0);
  await video.evaluate(async (element: HTMLVideoElement) => {
    element.muted = true;
    await element.play();
  });
  await expect.poll(() => video.evaluate((element: HTMLVideoElement) => element.currentTime)).toBeGreaterThan(0);
  expect(await video.evaluate((element: HTMLVideoElement) => [element.videoWidth, element.videoHeight])).toEqual([1080, 608]);
  expect(videoRequests.length).toBeGreaterThan(0);
  await page.goto("/works/");
  await expect(page.locator("#studioReel")).toHaveCount(0);
  await expect(page.locator("#work + #stories + .mini-cta .eyebrow")).toHaveText("03 / Tattoo enquiries");
});
test("consultation submits an enquiry and offers a follow-up message", async ({ page }) => {
  await page.route("**/api/inquiries/", async route => {
    expect(route.request().postDataJSON()).toMatchObject({
      name: "Test Visitor", phone: "+64 21 234 5678", idea: "Small linework design", source_path: "/contact/",
    });
    await route.fulfill({ status: 201, json: { ok: true } });
  });
  await page.goto("/contact/#book");
  await page.locator('input[name="name"]').fill("Test Visitor");
  await page.getByLabel("Phone number (optional)").fill("+64 21 234 5678");
  await page.locator('textarea[name="idea"]').fill("Small linework design");
  await page.locator("#enquiry button[type=submit]").click();
  await expect(page.locator("#status")).toContainText("submitted to the studio");
  await expect(page.locator("#sendWhatsApp")).toHaveAttribute("href", /wa\.me.*Test%20Visitor/);
});
test("legacy booking redirect", async ({page}) => {
  await page.goto("/book/");
  await expect(page).toHaveURL(/\/contact\/$/);
});

test("React portfolio filters and repeated previews", async ({ page }) => {
  await page.goto("/works/");
  await expect(page.locator("html")).toHaveAttribute("data-soulmarks-ready","true");
  await page.locator('[data-filter="blackgrey"]').click();
  await expect(page.locator('.project-card:visible')).toHaveCount(1);
  await page.locator('button.tile[data-slug="oni-flame"]').click();
  await expect(page.locator("#previewCount")).toContainText("1 / 3");
  await page.locator("#previewNext").click();
  await page.getByRole("button", {name:"Close project preview"}).click();
  await expect(page.locator("#detail")).not.toBeVisible();
  await page.locator('button.tile[data-slug="oni-flame"]').click();
  await expect(page.locator("#previewCount")).toContainText("1 / 3");
});
test("React consultation prefill", async ({page}) => {
  await page.goto("/contact/?concept=Oni%20Flame&style=blackgrey#book");
  await expect(page.locator('textarea[name="idea"]')).toHaveValue("I am interested in a design inspired by Oni Flame. ");
  await expect(page.locator('#style')).toHaveValue("Black & grey");
});

test("native detail viewer and deep link", async ({page})=>{
  await page.goto("/works/oni-flame/?media=2");
  await expect(page.locator("#mediaFull")).toBeVisible();
  await expect(page.locator("#fullCount")).toHaveText("2 / 3");
  await expect(page.locator("#fullDownload")).toHaveAttribute("href","/media/oni-flame-2.webp");
  await page.locator("#fullNext").click();
  await expect(page.locator("#fullCount")).toHaveText("3 / 3");
  await page.locator("#mediaFull .close").click();
  await expect(page.locator("#mediaFull")).not.toBeVisible();
  await expect(page.locator("#mediaCount")).toContainText("03 / 03");
  await page.locator("#thumbs button").first().click();
  await expect(page.locator("#fullCount")).toHaveText("1 / 3");
});
test("original download and responsive optimized photo", async ({page})=>{
  await page.goto("/works/oni-flame/");
  await expect(page.locator("#stageContent img")).toHaveAttribute("data-original-src","/media/oni-flame-1.webp");
  await expect(page.locator("#stageContent img")).toHaveAttribute("srcset",/_next\/image/);
  await expect(page.locator("#downloadMedia")).toHaveAttribute("href","/media/oni-flame-1.webp");
  await expect(page.locator("#thumbs button")).toHaveCount(3);
  await expect.poll(()=>page.locator("#stageContent img").evaluate((el:HTMLImageElement)=>el.complete && el.naturalWidth>0)).toBe(true);
});
test("concept project retains four items and defers video",async ({page})=>{
  await page.goto("/works/night-flight/");
  await expect(page.locator("#thumbs button")).toHaveCount(4);
  await page.locator("#thumbs button").last().click();
  await expect(page.locator("#mediaFull video")).toHaveAttribute("preload","none");
  await expect(page.locator("#fullDownload")).toHaveAttribute("href","/media/brand-preview.mp4");
});

test("SEO canonical and social metadata", async ({page}) => {
  await page.goto("/works/oni-flame/?media=2");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href","https://soulmarks-tattoos.vercel.app/works/oni-flame/");
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content","Oni Flame Tattoo | Soulmarks Tattoos");
  await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute("content","summary_large_image");
  const schema = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent() || "{}");
  expect(schema["@graph"].some((n:{"@type":string})=>n["@type"]==="TattooParlor")).toBe(true);
  expect(schema["@graph"].some((n:{"@type":string})=>n["@type"]==="CreativeWork")).toBe(true);
});
test("generated sitemap and robots", async ({request}) => {
  const sitemap = await request.get("/sitemap.xml");
  expect(sitemap.ok()).toBeTruthy();
  expect((await sitemap.text()).match(/<loc>/g)).toHaveLength(10);
  const robots = await request.get("/robots.txt");
  expect(robots.ok()).toBeTruthy();
  expect(await robots.text()).toContain("User-Agent: *");
});
test("legacy HTML path redirects to canonical route",async ({page}) => {
  await page.goto("/works/oni-flame/index.html");
  await expect(page).toHaveURL(/\/works\/oni-flame\/$/);
});

test("AI text and JSON resources",async ({request})=>{
  const index=await request.get("/llms.txt"),full=await request.get("/llms-full.txt");
  expect(index.ok()).toBeTruthy();expect(full.ok()).toBeTruthy();
  expect(await index.text()).toContain("# Soulmarks Tattoos");
  expect(await full.text()).toContain("How do I book?");
  const business=await (await request.get("/business.json")).json();
  expect(business.location.locality).toBe("New Lynn");
  expect(business.consultation.confirmsAppointment).toBe(false);
  const portfolio=await (await request.get("/portfolio.json")).json();
  expect(portfolio.projects).toHaveLength(5);
  expect(portfolio.projects.filter((p:{realStudioWork:boolean})=>p.realStudioWork)).toHaveLength(1);
  const doc=await request.get("/ai/works-oni-flame.md");
  expect(doc.ok()).toBeTruthy();expect(await doc.text()).toContain("Real studio tattoo project");
});

test("skip link moves keyboard focus to main",async ({page})=>{
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(page.locator("a.skip")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("main#home")).toBeFocused();
});
test("keyboard image viewer and focus restoration",async ({page})=>{
  await page.goto("/works/oni-flame/");
  const stage=page.locator("#stageContent");
  await stage.focus();await page.keyboard.press("Enter");
  await expect(page.locator("#mediaFull")).toBeVisible();
  await page.keyboard.press("ArrowRight");
  await expect(page.locator("#fullCount")).toHaveText("2 / 3");
  await page.keyboard.press("Escape");
  await expect(page.locator("#mediaFull")).not.toBeVisible();
  await expect(stage).toBeFocused();
});
test("reduced motion avoids branded loading overlay",async ({page})=>{
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.goto("/");
  await expect(page.locator(".preloader")).not.toBeVisible();
});
test("one compatibility bundle loaded",async ({page})=>{
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-soulmarks-ready","true");
  expect(await page.locator('script[src*="site-bundle.js"]').count()).toBe(1);
  expect(await page.locator('script[src*="/assets/media.js"]').count()).toBe(0);
});

test("mobile stage respects intrinsic image proportions",async ({page})=>{
  await page.setViewportSize({width:375,height:660});
  await page.goto("/works/oni-flame/");
  const stage=page.locator("#stageContent"),img=stage.locator("img");
  await expect(img).toBeVisible();
  await expect.poll(()=>img.evaluate((el:HTMLImageElement)=>el.complete && el.naturalWidth>0)).toBe(true);
  const rect=await img.boundingBox(),wrapper=await stage.boundingBox();
  expect(rect).not.toBeNull();expect(wrapper).not.toBeNull();
  expect(Math.abs(rect!.height-rect!.width)).toBeLessThan(3);
  expect(Math.abs(wrapper!.height-rect!.height)).toBeLessThan(3);
  expect(rect!.height).toBeLessThan(375);
});
test("project back navigation and related projects exclude current work",async ({page})=>{
  await page.goto("/works/oni-flame/");
  await expect(page.locator(".project-back a")).toHaveAttribute("href","/works/");
  const related=page.locator(".related-projects");
  await expect(related.locator(".project-card")).toHaveCount(4);
  await expect(related.locator('[data-slug="oni-flame"]')).toHaveCount(0);
  await related.locator("button.tile").first().click();
  await expect(page.locator("#detail")).toBeVisible();
  await page.getByRole("button", {name:"Close project preview"}).click();
  await page.locator(".project-back a").click();
  await expect(page).toHaveURL(/\/works\/$/);
});
test("phone footer and contact alignment and vector consultation logo",async ({page})=>{
  await page.setViewportSize({width:425,height:660});await page.goto("/contact/");
  await expect(page.locator(".footer-grid")).toHaveCSS("text-align","center");
  await expect(page.locator(".contact-grid .contact-block").first()).toHaveCSS("text-align","center");
  await expect(page.locator(".contact-grid .contact-block:nth-child(2) p")).toHaveCSS("font-weight","700");
  await expect(page.locator(".consult-monogram")).toBeVisible();
  const footer=page.locator(".footer-bottom");
  await expect(footer.locator("small")).toHaveText(/© \d{4} Soulmarks Tattoos Developed By Sriya/);
  await expect(footer.getByRole("link",{name:"Sriya",exact:true})).toHaveAttribute("href","https://ycusriya.online/");
  const bottom=await footer.boundingBox(),top=await footer.getByRole("link",{name:/Back to top/}).boundingBox();
  expect(bottom!.x+bottom!.width-(top!.x+top!.width)).toBeLessThan(35);
});

test("gallery frame stays bounded at phone, tablet and desktop widths",async ({page})=>{
  for(const width of [320,375,425,600,768,1024,1440]){
    await page.setViewportSize({width,height:660});
    await page.goto("/works/oni-flame/");
    const frame=page.locator(".media-stage"),image=page.locator("#stageContent img");
    await expect.poll(()=>image.evaluate((el:HTMLImageElement)=>el.complete&&el.naturalWidth>0)).toBe(true);
    const f=await frame.boundingBox(),i=await image.boundingBox();
    expect(f!.height).toBeLessThanOrEqual(451);
    expect(Math.abs(i!.width-i!.height)).toBeLessThan(3);
    expect(Math.abs(f!.height-i!.height)).toBeLessThan(4);
    await page.locator("#nextMedia").click();
    await expect(page.locator("#mediaCount")).toContainText("02 / 03");
    const info=await page.locator(".project-info").boundingBox(),related=await page.locator(".related-projects").boundingBox(),cta=await page.locator(".mini-cta").boundingBox();
    expect(related!.y-(info!.y+info!.height)).toBeGreaterThanOrEqual(30);
    expect(cta!.y).toBeGreaterThanOrEqual(related!.y+related!.height-1);
    if(width<=767) await expect(page.locator(".footer-grid>div").first()).toHaveCSS("text-align","center");
  }
});

test("collapsed navigation has bold text and red current section",async ({page})=>{
  for(const width of [320,375,425,768,1200]){
    await page.setViewportSize({width,height:660});
    await page.goto("/works/oni-flame/");
    await page.locator(".menu").click();
    const active=page.locator('#navlinks a[aria-current="page"]');
    await expect(active).toHaveText("Our work");
    await expect(active).toHaveCSS("font-weight","700");
    await expect(active).toHaveCSS("color","rgb(250, 32, 40)");
    expect(await active.evaluate(el=>parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(18);
    await page.keyboard.press("Escape");
    await expect(page.locator(".menu")).toHaveAttribute("aria-expanded","false");
  }
  await page.setViewportSize({width:1440,height:900});await page.goto("/works/");
  await expect(page.locator(".menu")).toBeHidden();
  await expect(page.locator('#navlinks a[aria-current="page"]')).toHaveCSS("font-size","14px");
});

test("collapsed menu fills viewport and closes with focus restored",async ({page})=>{
  for(const viewport of [{width:320,height:480},{width:375,height:660},{width:768,height:800},{width:1200,height:660}]){
    await page.setViewportSize(viewport);
    await page.goto("/works/oni-flame/");
    const toggle=page.locator(".menu");
    await toggle.click();
    await expect(toggle).toHaveText(/Close/);
    await expect(toggle).toHaveAttribute("aria-expanded","true");
    const overlay=await page.locator(".menu-expanded>.nav").boundingBox();
    expect(Math.abs(overlay!.x)).toBeLessThan(2);
    expect(Math.abs(overlay!.y)).toBeLessThan(2);
    expect(Math.abs(overlay!.width-viewport.width)).toBeLessThan(2);
    expect(Math.abs(overlay!.height-viewport.height)).toBeLessThan(2);
    await expect(page.locator('#navlinks a[aria-current="page"]')).toHaveText("Our work");
    await toggle.click();
    await expect(toggle).toHaveText(/Menu/);
    await expect(toggle).toHaveAttribute("aria-expanded","false");
    await toggle.click();await page.keyboard.press("Escape");
    await expect(toggle).toBeFocused();
    await expect(toggle).toHaveAttribute("aria-expanded","false");
  }
});

test("branded missing pages return 404 with recovery links",async ({page})=>{
  for(const route of ["/soulmarks-missing-page/","/works/soulmarks-missing-project/"]){
    const response=await page.goto(route);
    expect(response?.status()).toBe(404);
    await expect(page.locator("main h1")).toContainText("Lost the");
    await expect(page.getByRole("link",{name:"Back home ↗"})).toBeVisible();
    await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute("content",/noindex/);
  }
  await page.getByRole("link",{name:"Back home ↗"}).click();
  await expect(page).toHaveURL(/\/$/);
});
