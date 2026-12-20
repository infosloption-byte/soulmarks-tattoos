// Node 22+ HTTP smoke suite. Run against a local production build or live URL.
// No credentials, browser, external validator or account integration required.
import assert from "node:assert/strict";
const base=(process.env.BASE_URL || "http://localhost:3000").replace(/\/$/,"");
const canonical="https://soulmarks-tattoos.vercel.app";
const preview=process.env.EXPECT_PREVIEW==="1";
let checks=0,failures=0;
async function check(label,fn){try{await fn();checks++;console.log("PASS "+label)}catch(e){failures++;console.error("FAIL "+label+": "+e.message)}}
async function get(path,status=200,init={}){const r=await fetch(base+path,{...init,signal:AbortSignal.timeout(20000)});assert.equal(r.status,status,path);return r;}
let slugs = [];
await check("portfolio records", async () => {
  const { projects } = await (await get("/portfolio.json")).json();
  assert.ok(Array.isArray(projects));
  for (const project of projects) {
    assert.match(project.slug, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    assert.equal(project.url, canonical + "/works/" + project.slug + "/");
    assert.equal(typeof project.realStudioWork, "boolean");
    assert.ok(Array.isArray(project.media) && project.media.length);
  }
  slugs = projects.map(project => project.slug);
  assert.equal(new Set(slugs).size, slugs.length);
});
const routes = ["/", "/works/", "/studio/", "/process/", "/contact/", ...slugs.map(slug => "/works/" + slug + "/")];
const docs = ["home", "works", "studio", "process", "contact", ...slugs.map(slug => "works-" + slug)];
for(const path of routes)await check("page, canonical, SEO and security "+path,async()=>{
  const r=await get(path),s=await r.text();
  assert.equal(r.headers.get("x-content-type-options"),"nosniff");
  assert.equal(r.headers.get("referrer-policy"),"strict-origin-when-cross-origin");
  const csp=r.headers.get(preview?"content-security-policy-report-only":"content-security-policy");
  assert.ok(csp?.includes("object-src 'none'")&&csp.includes("frame-ancestors 'none'")&&!csp.includes("unsafe-eval"));
  assert.ok(s.includes('rel="canonical" href="'+canonical+path+'"'));
  assert.ok(s.includes('property="og:title"')&&s.includes('type="text/markdown"'));
  assert.ok(s.includes(preview?'content="noindex, nofollow"':'content="index, follow"'));
  assert.match(s, /class="wrap footer-bottom"><small>[^<]*<span id="year">\d+<\/span> Soulmarks Tattoos[\s\S]*?href="https:\/\/ycusriya.online\/"[^>]*>Sriya<\/a><\/small>/);
  const main=s.match(/<main\b[\s\S]*?<\/main>/)?.[0];assert.ok(main);assert.equal((main.match(/<h1\b/g)||[]).length,1);
  const raw=s.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1];const graph=JSON.parse(raw)["@graph"];assert.ok(graph.some(n=>n["@type"]==="TattooParlor"));
});
await check("canonical sitemap",async()=>{const s=await(await get("/sitemap.xml")).text();const urls=[...s.matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1]).sort();assert.deepEqual(urls,routes.map(p=>canonical+p).sort())});
await check("crawler directives",async()=>{const s=await(await get("/robots.txt")).text();assert.ok(preview?s.includes("Disallow: /"):s.includes("OAI-SearchBot")&&s.includes("Allow: /")&&s.includes(canonical+"/sitemap.xml"))});
for(const name of ["llms.txt","llms-full.txt"])await check(name,async()=>{assert.ok((await(await get("/"+name)).text()).includes("# Soulmarks Tattoos"))});
await check("business profile",async()=>{const b=await(await get("/business.json")).json();assert.equal(b.location.locality,"New Lynn");assert.equal(b.consultation.confirmsAppointment,false)});
for(const doc of docs)await check("Markdown "+doc,async()=>{const r=await get("/ai/"+doc+".md");assert.ok((await r.text()).startsWith("# "));assert.ok(r.headers.get("content-type")?.includes("text/markdown"))});
for(const path of ["/assets/site.css?v=0610","/assets/site-bundle.js?v=0610","/media/studio.webp","/media/oni-flame-1.webp"])await check("asset and caching "+path,async()=>{const r=await get(path);assert.ok(r.headers.get("cache-control")?.includes("max-age=3600"));await r.body?.cancel()});
await check("homepage video byte ranges",async()=>{const r=await get("/media/homepage-video-v2.mp4",206,{headers:{Range:"bytes=0-4095"}});assert.match(r.headers.get("content-type")||"",/^video\/mp4/);assert.match(r.headers.get("content-range")||"",/^bytes 0-4095\/\d+$/);assert.equal((await r.arrayBuffer()).byteLength,4096)});
await check("optimized photograph",async()=>{const r=await get("/_next/image/?url=%2Fmedia%2Foni-flame-1.webp&w=384&q=85");assert.ok(r.headers.get("content-type")?.startsWith("image/"));await r.body?.cancel()});
for(const path of ["/soulmarks-missing-page/","/works/soulmarks-missing-project/"])await check("branded 404 "+path,async()=>{const s=await(await get(path,404)).text();assert.ok(s.includes("Lost the")&&s.includes("Back home")&&s.includes("noindex"))});
for(const [from,to] of [["/book/","/contact/"],["/works/oni-flame/index.html","/works/oni-flame/"]])await check("legacy redirect "+from,async()=>{const r=await fetch(base+from,{redirect:"follow",signal:AbortSignal.timeout(20000)});assert.equal(r.status,to.startsWith("/works/") && !slugs.includes("oni-flame") ? 404 : 200);assert.equal(new URL(r.url).pathname,to);await r.body?.cancel()});
if (process.env.EXPECT_ADMIN_DISABLED === "1") {
  for (const path of ["/admin/", "/admin/login/", "/admin/mfa/"]) {
    await check("unconfigured admin " + path, async () => {
      const response = await get(path,404);
      assert.match(response.headers.get("x-robots-tag") || "", /noindex/);
      assert.match(response.headers.get("cache-control") || "", /no-store/);
      await response.body?.cancel();
    });
  }
}
if (process.env.EXPECT_ADMIN_ACTIVE === "1") {
  for (const path of ["/admin/", "/admin/projects/"]) {
    await check("owner sign-in gate " + path, async () => {
      const response = await get(path);
      assert.equal(new URL(response.url).pathname, "/admin/login/");
      assert.match(response.headers.get("x-robots-tag") || "", /noindex/);
      assert.match(response.headers.get("cache-control") || "", /no-store/);
      assert.match(await response.text(), /Studio sign-in/);
    });
  }
}
console.log(JSON.stringify({passed:checks,failed:failures,base}));if(failures)process.exitCode=1;
