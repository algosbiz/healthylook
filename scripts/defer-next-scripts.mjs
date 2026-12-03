/**
 * Patches Next's page renderer so that every public page goes out with its
 * React/Next bundle deferred to the visitor's first interaction, and its
 * lazy pictures held until they actually reach the screen.
 *
 *   node scripts/defer-next-scripts.mjs
 *
 * Runs after every `npm install` and before every `npm run build`
 * (package.json's postinstall and prebuild), so node_modules is patched on
 * Vercel as well as locally. It is idempotent. `next dev` uses the .dev
 * runtime and is NOT patched: in development the bundle and the pictures
 * load at once, exactly as before.
 *
 * Ported from the diving-komodo site (tools/defer-next-scripts.mjs), where
 * the same two edits took PageSpeed mobile from 92-93 to 97-100.
 *
 * ── WHICH PAGES ──────────────────────────────────────────────────────────
 * Only documents carrying the marker element `<i hidden="" data-ld-defer="">`
 * (src/components/DeferMarker.tsx). The layout renders it on public pages
 * outside draft mode; /admin, /studio and Sanity's Presentation preview do
 * not get it and are left exactly as Next renders them.
 *
 * ── WHAT IT CHANGES ──────────────────────────────────────────────────────
 *  - The bundle: every `<script src="/_next/…">` and its preload comes out,
 *    and a small inline loader before </head> adds them back on the
 *    visitor's first scroll, touch, click, key or mouse move. The browser's
 *    own events do not count (a mousemove that moved nothing, a scroll still
 *    at the top). A button tapped before React is there (burger menu,
 *    accordion, carousel arrow) is tapped again once it is (`ld:hydrated`,
 *    fired by src/components/Hydrated.tsx), and a form submitted before then
 *    is held and re-submitted through React, never by the browser (which
 *    would put the fields in the address bar). Next's inline payload
 *    scripts stay, as do the stylesheets.
 *  - The pictures: every `<img loading="lazy">` is sent without its address
 *    (`src`, `srcset` and its alt text become `data-ld-*`), and an inline
 *    script restores them when the picture reaches the screen — exactly the
 *    screen until the first scroll, then one screen ahead. Chrome's own
 *    loading="lazy" fetches 1,250 px ahead (2,500 px on a slow connection),
 *    which on a phone is everything down to the third section. Eager images
 *    (the logo, the hero, anything with `priority`) are untouched, and so
 *    are their preloads. A visitor whose user agent names a bot gets every
 *    address at once, because Cloudflare and Vercel keep one copy of the
 *    page for everyone.
 *
 * ── WHY IN THE RENDERER ──────────────────────────────────────────────────
 * Pages are prerendered at build time and re-rendered by ISR (hourly, and
 * on the Sanity webhook). Edited here, every one of those renderings is,
 * and the copy Vercel caches is the edited one. Doing it in middleware
 * would mean answering with a response of its own, which Vercel's cache
 * never holds.
 *
 * ── HOW ──────────────────────────────────────────────────────────────────
 * Next renders through a precompiled, minified bundle
 * (next/dist/compiled/next-server/app-page*.runtime.prod.js), and every way
 * it renders HTML passes the document through one function: the one that
 * inserts server HTML before </head>. This wraps that function, holds the
 * document to its end and edits it whole. The function is found by its
 * shape rather than its minified name; if a Next upgrade changes the shape
 * this exits with an error and the build stops, rather than silently
 * shipping a site whose bundle is not deferred.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DIR = path.join(ROOT, "node_modules/next/dist/compiled/next-server");
const MAIN = "app-page.runtime.prod.js";
const MARK = "__ldDeferPage";
/* this version of the patch; an earlier one is replaced */
const VERSION = "/*hla-defer-page:3*/";

/* The head-insertion transform, minified: `function I(e){let t=!1,r=!1;return
   new TransformStream({async transform(n,i){r=!0;let a=await e();if(t){…`. */
const SHAPE = /function (\w+)\((\w+)\)\{let (\w+)=!1,(\w+)=!1;return new TransformStream\(\{async transform\((\w+),(\w+)\)\{\4=!0;let (\w+)=await \2\(\);if\(\3\)\{/g;
/* an earlier version's wrapper, up to the function it wraps */
const OLD = new RegExp(`function ${MARK}\\(inner\\)\\{[\\s\\S]*?(?=function \\w+\\(\\w+\\)\\{return ${MARK}\\(${MARK}_head\\(\\w+\\)\\)\\})`);

/* Runs on the server, inside Next's renderer, on the whole document. A plain
   function, written into the renderer as source (Function.prototype.toString),
   so everything it uses must be inside it. */
function ldPage(html) {
  /* the marker element itself, not its copy in the RSC payload (which is
     JSON and never contains `data-ld-defer=""`) */
  if (!html.includes('data-ld-defer=""')) return html;

  /* ------------------------------------------------------ the bundle -- */
  var SCRIPT = /<script\b([^>]*)\bsrc="(\/_next\/[^"]+)"([^>]*)><\/script>/g;
  var PRELOAD = /<link\b[^>]*\brel="preload"[^>]*\bas="script"[^>]*>|<link\b[^>]*\bas="script"[^>]*\brel="preload"[^>]*>/g;
  /* `name="value"` pairs (and bare names) of a tag, minus `src` */
  var attributes = function (text) {
    var out = {};
    for (var m of text.matchAll(/([\w:-]+)(?:="([^"]*)")?/g)) {
      var name = m[1].toLowerCase();
      if (name !== "src") out[name] = (m[2] ?? "").replace(/&amp;/g, "&");
    }
    return out;
  };
  var loader = function (scripts) {
    return `<script>(function (w, d) {
  var scripts = ${JSON.stringify(scripts).replace(/</g, "\\u003c")};
  var events = ['scroll', 'wheel', 'touchstart', 'pointerdown', 'mousemove', 'keydown'];
  var opts = { passive: true, capture: true };
  var started = false, pending = null, pendingForm = null;
  function start(e) {
    if (started) return;
    if (e && e.type === 'mousemove' && !e.movementX && !e.movementY) return;
    if (e && e.type === 'scroll' && !(w.scrollY || w.pageYOffset)) return;
    started = true;
    events.forEach(function (e) { w.removeEventListener(e, start, opts); });
    scripts.forEach(function (s) {
      var el = d.createElement('script');
      for (var k in s[1]) el.setAttribute(k, s[1][k]);
      el.src = s[0];
      el.async = true;
      d.head.appendChild(el);
    });
  }
  events.forEach(function (e) { w.addEventListener(e, start, opts); });
  d.addEventListener('click', function (e) {
    if (w.__ldHydrated || !e.target.closest) return;
    var el = e.target.closest('button, [role="button"]');
    if (!el) return;
    start();
    if (el.type === 'submit' && el.form) return;
    pending = el;
  }, true);
  d.addEventListener('submit', function (e) {
    if (w.__ldHydrated) return;
    e.preventDefault();
    pendingForm = e.target;
    start();
  }, true);
  d.addEventListener('ld:hydrated', function () {
    var el = pending, form = pendingForm;
    pending = pendingForm = null;
    if (el && d.contains(el)) el.click();
    if (form && d.contains(form) && form.requestSubmit) form.requestSubmit();
  });
})(window, document);</script>`;
  };
  var deferBundle = function (html) {
    if (!html.includes("</head>")) return html;
    var scripts = [];
    var rest = html
      .replace(SCRIPT, function (_tag, before, src, after) {
        scripts.push([src.replace(/&amp;/g, "&"), attributes(before + " " + after)]);
        return "";
      })
      .replace(PRELOAD, function (tag) { return /\bhref="\/_next\//.test(tag) ? "" : tag; });
    if (!scripts.length) return html;
    return rest.replace("</head>", function () { return loader(scripts) + "</head>"; });
  };

  /* ---------------------------------------------------- the pictures -- */
  /* only what Next already marks lazy; eager images (logo, hero, anything
     with `priority`) keep their address and their preload */
  var LAZY = /\bloading="lazy"/i;
  /* what is not markup is left alone: scripts, <noscript> */
  var PIECES = /(<script\b[\s\S]*?<\/script>|<noscript\b[\s\S]*?<\/noscript>)|<img\b[^>]*>/g;
  var holdImg = function (tag) {
    return !LAZY.test(tag)
      ? tag
      : tag
          .replace(/ src="/, ' data-ld-src="')
          .replace(/ srcset="/i, ' data-ld-srcset="')
          .replace(/ alt="([^"]+)"/, ' alt="" data-ld-alt="$1"');
  };
  var LOADER = `<script>(function (w, d) {
  var held = 'img[data-ld-src],img[data-ld-srcset]';
  function show(img) {
    var set = img.getAttribute('data-ld-srcset'), src = img.getAttribute('data-ld-src'), alt = img.getAttribute('data-ld-alt');
    img.removeAttribute('data-ld-srcset'); img.removeAttribute('data-ld-src'); img.removeAttribute('data-ld-alt');
    if (alt != null) img.alt = alt;
    if (set != null && !img.hasAttribute('srcset')) img.srcset = set;
    if (src != null && !img.hasAttribute('src')) img.src = src;
    /* a marquee or carousel ([data-ld-group]) clips its own pictures, so
       they would load only as they slide in: one on screen releases them all */
    var g = img.closest && img.closest('[data-ld-group]');
    if (g && !g.hasAttribute('data-ld-shown')) {
      g.setAttribute('data-ld-shown', '');
      g.querySelectorAll(held).forEach(show);
    }
  }
  if (!w.IntersectionObserver || /bot|crawl|spider|slurp/i.test(navigator.userAgent)) {
    d.querySelectorAll(held).forEach(show);
    d.addEventListener('DOMContentLoaded', function () { d.querySelectorAll(held).forEach(show); });
    return;
  }
  var waiting = [], queued = false;
  function hidden(img) {
    return img.checkVisibility ? !img.checkVisibility({ visibilityProperty: true }) : getComputedStyle(img).visibility === 'hidden';
  }
  function seen(entries, o) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      o.unobserve(e.target);
      if (!hidden(e.target)) show(e.target);
      else if (waiting.indexOf(e.target) < 0) waiting.push(e.target);
    });
  }
  function check() {
    waiting = waiting.filter(function (img) { if (hidden(img)) return true; show(img); return false; });
  }
  function recheck() {
    if (queued || !waiting.length) return;
    queued = true;
    requestAnimationFrame(check);
    setTimeout(function () { queued = false; check(); }, 250);
  }
  ['mouseover', 'focusin', 'click', 'transitionrun'].forEach(function (t) { d.addEventListener(t, recheck, true); });
  var io = new IntersectionObserver(seen), ahead = false;
  function watch() {
    d.querySelectorAll(held).forEach(function (img) {
      /* copied into a group already released (MarqueeClone's second half) */
      if (img.closest('[data-ld-shown]')) show(img); else io.observe(img);
    });
  }
  function widen() {
    if (ahead || !(w.scrollY || w.pageYOffset || w.__ldHydrated)) return;
    ahead = true;
    w.removeEventListener('scroll', widen);
    io.disconnect();
    io = new IntersectionObserver(seen, { rootMargin: '100% 100%' });
    watch();
  }
  watch();
  d.addEventListener('DOMContentLoaded', watch);
  /* markup copied on the client after hydration (MarqueeClone) copies the
     held attributes too; whoever copies it asks for a fresh look */
  d.addEventListener('ld:watch', watch);
  w.addEventListener('scroll', widen, { passive: true });
  d.addEventListener('ld:hydrated', widen);
})(window, document);</script>`;
  var holdImages = function (html) {
    var at = html.indexOf("<body");
    if (at < 0) return html;
    var head = html.slice(0, at);
    var body = html.slice(at).replace(PIECES, function (piece, other) { return other ? piece : holdImg(piece); });
    if (!body.includes("data-ld-src")) return head + body;
    /* the script goes where the markup ends and Next's payload begins, so
       pictures on the first screen do not wait for the rest of the file */
    var end = body.search(/<script>\(?self\.__next_f/);
    return head + (end > 0 ? body.slice(0, end) + LOADER + body.slice(end) : body.replace("</body>", function () { return LOADER + "</body>"; }));
  };

  return holdImages(deferBundle(html));
}

/* Wraps the head-insertion transform: what it streams is held to the end of
   the document, edited, and sent on. */
const WRAPPER = `function ${MARK}(inner){${VERSION}var dec=new TextDecoder(),enc=new TextEncoder(),html='';${ldPage.toString()}var outer=new TransformStream({transform:function(chunk){html+=dec.decode(chunk,{stream:true})},flush:function(ctl){html+=dec.decode();if(html)ctl.enqueue(enc.encode(ldPage(html)))}});inner.readable.pipeTo(outer.writable).catch(function(){});return{writable:inner.writable,readable:outer.readable}}`;

function patch(file) {
  const src = fs.readFileSync(file, "utf8");
  if (src.includes(VERSION)) return "already patched";
  if (src.includes(MARK)) {
    const old = src.match(OLD);
    if (!old) return null;
    fs.writeFileSync(file, src.slice(0, old.index) + WRAPPER + src.slice(old.index + old[0].length));
    return "patched (earlier version replaced)";
  }
  const found = [...src.matchAll(SHAPE)].filter((m) => src.slice(m.index, m.index + 700).includes("CLOSED.HEAD"));
  if (found.length !== 1) return null;
  const [whole, name, arg] = found[0];
  const orig = `${MARK}_head`;
  const replaced = `${WRAPPER}function ${name}(${arg}){return ${MARK}(${orig}(${arg}))}function ${orig}(${arg})` + whole.slice(`function ${name}(${arg})`.length);
  fs.writeFileSync(file, src.slice(0, found[0].index) + replaced + src.slice(found[0].index + whole.length));
  return "patched";
}

if (!fs.existsSync(DIR)) {
  console.log("defer-next-scripts: next is not installed yet, nothing to patch");
  process.exit(0);
}
let failed = false;
for (const f of fs.readdirSync(DIR).filter((f) => /^app-page.*\.runtime\.prod\.js$/.test(f))) {
  const result = patch(path.join(DIR, f));
  if (result) console.log(`defer-next-scripts: ${f} ${result}`);
  else if (f === MAIN) {
    console.error(
      `defer-next-scripts: ${f} has no head-insertion transform of the expected shape.\n` +
        "Next has changed. Update SHAPE in scripts/defer-next-scripts.mjs before building.",
    );
    failed = true;
  } else console.warn(`defer-next-scripts: ${f} not patched (shape not found; this runtime is not used by this build)`);
}
process.exit(failed ? 1 : 0);
