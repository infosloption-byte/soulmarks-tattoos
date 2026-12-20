import { readFileSync, writeFileSync, mkdirSync, cpSync, readdirSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const publicDir = join(root, "public");
mkdirSync(publicDir, { recursive: true });
for (const dir of ["assets", "media"]) {
  cpSync(join(root, dir), join(publicDir, dir), { recursive: true, force: true });
}
for (const file of readdirSync(root)) {
  if (/^(favicon|apple-touch-icon|android-chrome)/.test(file)) cpSync(join(root, file), join(publicDir, file), { force: true });
}
for (const file of ["site.webmanifest"]) {
  if (readdirSync(root).includes(file)) cpSync(join(root, file), join(publicDir, file), { force: true });
}
// The accepted v0.4.2 source pages are the canonical parity fixtures.
// Extract exact trusted source fragments at build time; no external HTML or user content.
const projects = readdirSync(join(root, "works"), { withFileTypes: true })
  .filter(entry => entry.isDirectory())
  .map(entry => entry.name).sort();
const routes = ["", "works", "studio", "process", "contact", ...projects.map(slug => "works/" + slug)];
const pages = {};
function required(match, message) {
  if (!match) throw new Error(message);
  return match[1];
}
function decode(value) {
  return value.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
}
for (const route of routes) {
  const file = join(root, route, "index.html");
  const html = readFileSync(file, "utf8");
  const body = required(html.match(/<body\b[^>]*>([\s\S]*?)<\/body>/i), file + ": missing body");
  const header = required(body.match(/(<header\b[\s\S]*?<\/header>)/i), file + ": missing header");
  const main = required(body.match(/(<main\b[\s\S]*?<\/main>)/i), file + ": missing main");
  const footer = required(body.match(/(<footer\b[\s\S]*?<\/footer>)/i), file + ": missing footer");
  const before = body.slice(0, body.indexOf(header));
  const after = body.slice(body.indexOf(footer) + footer.length);
  if (before + header + main + footer + after !== body) throw new Error(file + ": unexpected markup between sections");
  pages[route] = {
    title: decode(required(html.match(/<title>([\s\S]*?)<\/title>/i), file + ": missing title")),
    description: decode(required(html.match(/<meta name="description" content="([^"]*)"/i), file + ": missing description")),
    before, header, main, footer, after,
  };
  if ((main.match(/<h1\b/g) || []).length !== 1) throw new Error(file + ": expected one H1");
}
mkdirSync(join(root, "src", "generated"), { recursive: true });
writeFileSync(join(root, "src", "generated", "pages.json"), JSON.stringify(pages));
console.log("Preserved original content and asset paths for " + routes.length + " statically generated routes.");

// Typed media data consumed by native React portfolio components.
const mediaSource = readFileSync(join(root, "assets", "media.js"), "utf8");
const mediaJSON = required(mediaSource.match(/window\.SOULMARKS_MEDIA\s*=\s*([\s\S]+);\s*$/), "Invalid media data");
writeFileSync(join(root, "src", "generated", "media.json"), JSON.stringify(JSON.parse(mediaJSON)));

// One deferred compatibility request, not a serial media-manifest/runtime waterfall.
const runtimeSource = readFileSync(join(root,"assets","site-runtime.js"),"utf8");
writeFileSync(join(publicDir,"assets","site-bundle.js"),mediaSource+"\n;\n(()=>{\n"+runtimeSource+"\n})();\n");
