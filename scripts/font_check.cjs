// The panel's fonts in the design preview (frontend/.preview, built by
// `npx vite build -c vite.preview.config.ts`), proved in Chromium (Phase 18):
//
// - a camera named in Latin Extended letters ("Wejście główne") fetches the
//   latin-ext files and is set in them: its name is a different width with
//   those files blocked;
// - a page of basic-Latin names fetches no latin-ext file (the preview with
//   &names=basic, without that camera);
// - the first faces are asked for as the module runs (preloads);
// - with every font file blocked, the stand-ins (fonts.ts) keep the page's
//   words where Barlow puts them: no line rewraps, no line moves more than
//   2 px, the words' widths within 2% of Barlow's (along a line a word may
//   shift by the small differences of the words before it: reported).
//
//   cd frontend && NODE_PATH="$(npm root -g)" node ../scripts/font_check.cjs
const { chromium } = require("playwright");
const { serve, NOW, ZONE } = require("./preview_serve.cjs");

const MOVE_PX = 2;
// The pages compared fonts blocked versus allowed (non-admin, as most see them).
const PAGES = [
  ["playback 1440×900", 1440, 900, "#playback/cam-fyr"],
  ["playback 390×844", 390, 844, "#playback/cam-fyr"],
  ["events 1440×900", 1440, 900, "#events"],
  ["devices 1440×900", 1440, 900, "#devices"],
];

async function open(browser, origin, width, height, hash, { block } = {}) {
  const page = await browser.newPage({ viewport: { width, height }, timezoneId: ZONE });
  await page.clock.setFixedTime(new Date(NOW));
  const fonts = [];
  await page.route("**/*.woff2", (route) => {
    const url = route.request().url();
    if (block && block.test(url)) return route.abort();
    fonts.push(url.split("/").pop());
    return route.continue();
  });
  await page.goto(`${origin}/index.html?theme=light&admin=0${hash}`);
  await page.waitForTimeout(1500);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
  return { page, fonts };
}

/** Every element with words of its own, through the shadow roots: its place, size and line count. */
function words(page) {
  return page.evaluate(() => {
    const out = [];
    const walk = (root, path) => {
      for (const [index, el] of [...root.children].entries()) {
        const here = `${path}/${el.localName}${el.id ? `#${el.id}` : ""}[${index}]`;
        const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
        if (own && el.checkVisibility()) {
          const r = el.getBoundingClientRect();
          if (r.width && r.height && r.bottom > 0 && r.top < innerHeight) {
            const range = document.createRange();
            range.selectNodeContents(el);
            const lines = new Set([...range.getClientRects()].map((l) => Math.round(l.top))).size;
            out.push({ path: here, text: el.textContent.trim().replace(/\s+/g, " ").slice(0, 30), x: r.x, y: r.y, w: r.width, h: r.height, lines });
          }
        }
        if (el.shadowRoot) walk(el.shadowRoot, `${here}>`);
        walk(el, here);
      }
    };
    walk(document, "");
    return out;
  });
}

/** The width of the chosen camera's name in the picker. */
function chosenWidth(page) {
  return page.evaluate(() => {
    const find = (root, sel) => {
      const hit = root.querySelector(sel);
      if (hit) return hit;
      for (const el of root.querySelectorAll("*")) {
        const found = el.shadowRoot && find(el.shadowRoot, sel);
        if (found) return found;
      }
      return null;
    };
    const chip = find(document, '.picker [aria-checked="true"]');
    const name = [...(chip?.querySelectorAll("span") ?? [])].find((s) => /Wej/.test(s.textContent)) ?? chip;
    const r = name.getBoundingClientRect();
    return { text: name.textContent.trim(), width: Math.round(r.width * 10) / 10, family: getComputedStyle(name).fontFamily };
  });
}

async function main() {
  const server = await serve();
  const origin = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch();
  const failures = [];
  const fail = (what) => {
    failures.push(what);
    console.log(`  FAIL ${what}`);
  };
  try {
    console.log("Latin Extended names:");
    const ext = await open(browser, origin, 1440, 900, "#playback/cam-entry");
    const withExt = await chosenWidth(ext.page);
    const extFetched = ext.fonts.filter((f) => f.includes("latin-ext"));
    await ext.page.close();
    const blocked = await open(browser, origin, 1440, 900, "#playback/cam-entry", { block: /latin-ext/ });
    const withoutExt = await chosenWidth(blocked.page);
    await blocked.page.close();
    console.log(`  "${withExt.text}": ${withExt.width} px with the latin-ext files, ${withoutExt.width} px with them blocked; fetched ${extFetched.join(", ") || "none"}`);
    if (!extFetched.length) fail("a Latin Extended name fetched no latin-ext file");
    if (Math.abs(withExt.width - withoutExt.width) < 0.5) fail("the Latin Extended name is the same width with the latin-ext files blocked: they are not used");

    const basic = await open(browser, origin, 1440, 900, "&names=basic#playback/cam-fyr");
    const basicExt = basic.fonts.filter((f) => f.includes("latin-ext"));
    console.log(`  basic-Latin page fetched: ${basic.fonts.join(", ")}`);
    if (basicExt.length) fail(`a page of basic-Latin names fetched ${basicExt.join(", ")}`);
    const preloads = await basic.page.evaluate(() => [...document.querySelectorAll('link[rel="preload"][as="font"]')].map((l) => l.href.split("/").pop()));
    console.log(`  preloaded: ${preloads.join(", ")}`);
    for (const file of ["barlow-400.woff2", "barlow-500.woff2", "barlow-semi-condensed-600.woff2"]) {
      if (!preloads.includes(file)) fail(`${file} is not preloaded`);
    }
    await basic.page.close();

    console.log(`the stand-ins (every font file blocked versus allowed; no rewrap, no line moves over ${MOVE_PX} px, widths within 2%):`);
    for (const [name, width, height, hash] of PAGES) {
      const allowed = await open(browser, origin, width, height, hash);
      const a = await words(allowed.page);
      await allowed.page.close();
      const without = await open(browser, origin, width, height, hash, { block: /\.woff2/ });
      const b = new Map((await words(without.page)).map((w) => [w.path, w]));
      await without.page.close();
      let worst = { move: 0, what: "" };
      let worstX = { move: 0, what: "" };
      let widthSum = [0, 0];
      const problems = [];
      for (const w of a) {
        const o = b.get(w.path);
        if (!o) continue;
        // Down the page: a line's place (its box's top and height). Along a
        // line: words after other words shift by those words' small
        // differences in width (reported, judged by the widths' total).
        const move = Math.max(Math.abs(o.y - w.y), Math.abs(o.h - w.h));
        const along = Math.abs(o.x - w.x);
        if (move > worst.move) worst = { move, what: w.text };
        if (along > worstX.move) worstX = { move: along, what: w.text };
        if (o.lines !== w.lines) problems.push(`"${w.text}" ${w.lines} line(s), ${o.lines} with the stand-ins`);
        else if (move > MOVE_PX) problems.push(`"${w.text}" moves ${move.toFixed(1)} px down the page`);
        widthSum = [widthSum[0] + w.w, widthSum[1] + o.w];
      }
      const ratio = widthSum[1] / widthSum[0];
      console.log(
        `  ${name.padEnd(18)} ${a.length} texts, widths ${((ratio - 1) * 100).toFixed(1)}%, largest move down ${worst.move.toFixed(1)} px ("${worst.what}"), along a line ${worstX.move.toFixed(1)} px ("${worstX.what}")`,
      );
      if (Math.abs(ratio - 1) > 0.02) problems.push(`the words' widths differ by ${((ratio - 1) * 100).toFixed(1)}% (2% at most)`);
      for (const p of problems) fail(`${name}: ${p}`);
    }
  } finally {
    await browser.close();
    server.close();
  }
  console.log(failures.length ? `\n${failures.length} failures` : "\nall font checks pass");
  process.exitCode = failures.length ? 1 : 0;
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
