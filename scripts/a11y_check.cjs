// The accessibility check (docs/IMPLEMENTATION_PLAN.md, Phase 4 step 5): every
// view of the design preview (frontend/.preview, from `npx vite build -c
// vite.preview.config.ts`), light and dark, desktop and phone, is checked by
// axe-core against WCAG 2.1 AA, inside the panel's shadow roots. Then the
// keyboard: Tab goes through each view, and everything it reaches must have a
// name, and show where the focus is.
//
//   node scripts/a11y_check.cjs [preview-dir] [--tabs]
//
// --tabs prints each view's Tab order. Any violation fails the check.
const { chromium } = require("playwright");
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const args = process.argv.slice(2);
const ROOT = path.resolve(args.find((a) => !a.startsWith("--")) ?? path.join(__dirname, "..", "frontend", ".preview"));
const SHOW_TABS = args.includes("--tabs");
// --only=wall,wall-layout: check just these views (all by default).
const ONLY = args.find((a) => a.startsWith("--only="))?.slice("--only=".length).split(",");
const AXE = require.resolve("axe-core/axe.min.js", { paths: [path.join(__dirname, "..", "frontend")] });
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".jpg": "image/jpeg", ".woff2": "font/woff2", ".mp4": "video/mp4" };
// The preview's now (fake-hass.ts NOW) and Home Assistant's time zone there:
// the calendar, the strip and the now line as on the preview's own day.
const NOW = "2026-10-27T21:24:13-05:00";
const ZONE = "America/Chicago";
// The synthetic recording (frontend/preview/make-media.sh): without it the
// playing state cannot be shown, and is left out (said so).
const HAS_RECORDING = fs.existsSync(path.join(ROOT, "media", "recording.mp4"));

// Every view, and the states that change what is on it: a query and hash,
// or that and what to press first (a selector, through the shadow roots), a
// key to press after it, and the windows to check it at (VIEWPORTS by default).
const VIEWS = {
  live: "",
  events: "#events",
  devices: "#devices",
  overview: "#device/cam-fyr/overview",
  "live-tab": "#device/cam-fyr/live",
  settings: "#device/cam-fyr/settings",
  playback: "#playback/cam-fyr",
  "playback-home": "#playback",
  // A busy day: motion folded, and one run of it open.
  "playback-busy": "&busy=1#playback/cam-fyl",
  "playback-motion": { hash: "&busy=1#playback/cam-fyl", press: "button.run" },
  "changed-playback": "&degraded=changed#playback/cam-fyr",
  "live-check": "#live-check",
  "no-recordings": "#playback/cam-laundry",
  "continuous-playback": "#playback/cam-garage",
  "event-pictures": "&elsewhere=cam-door#playback/cam-door",
  dashboard: "&dashboard=1",
  "offline-board": "&offline=cam-dogs,cam-garage",
  "tile-errors": "&fail=tiles",
  "day-error": "&fail=day#playback/cam-fyr",
  "playback-loading": "&slow=day#playback/cam-fyr",
  "playback-empty-day": "&empty=day#playback/cam-fyr",
  // An address whose camera Home Assistant no longer has.
  "playback-unknown": "#playback/cam-gone",
  "playback-starting": { hash: "&slow=play#playback/cam-fyr", press: "button.row" },
  "failed-start": { hash: "&fail=play#playback/cam-fyr", press: "button.row" },
  ...(HAS_RECORDING ? { "playback-playing": { hash: "#playback/cam-fyr", press: "button.row", wait: 2000 } } : {}),
  "disk-not-ready": "&disk=cam-door#device/cam-door/overview",
  "busy-events": { hash: "&busy=1#events", press: "button.run" },
  "camera-today": "&busy=1#device/cam-fyl/live",
  "no-devices": "&degraded=none",
  "not-running": "&degraded=stopped",
  "changed-board": "&degraded=changed",
  "changed-devices": "&degraded=changed#devices",
  "ptz-controls": "#device/cam-laundry/live",
  "light-and-siren": "#device/cam-fyl/live",
  "siren-confirm": { hash: "#device/cam-fyl/live", press: "button.siren" },
  "full-screen": { hash: "", press: ".corner-button.full" },
  "debug-view": { hash: "", press: ".corner-button.info" },
  "about-setting": { hash: "#device/cam-fyr/settings", press: "button.about" },
  "unusual-why": { hash: "#events", press: "details.why summary" },
  wall: "#wall",
  "wall-layout": { hash: "#wall/front", press: "rv-wall .bar button[aria-expanded]" },
  "wall-arrange": { hash: "#wall/tour", press: "rv-wall .bar button[aria-pressed]" },
  // Playback in a short laptop window and on a phone held sideways.
  "playback-short": { hash: "#playback/cam-fyr", sizes: { short: { width: 1366, height: 650 } } },
  "playback-landscape": {
    hash: "#playback/cam-fyr",
    sizes: { landscape: { width: 844, height: 390 }, "landscape-667": { width: 667, height: 375 }, "landscape-932": { width: 932, height: 430 } },
  },
  // Home Assistant's sidebar open beside the panel (256 px of the window).
  "playback-sidebar": { hash: "#playback/cam-fyr", sizes: { sidebar: { width: 1280, height: 720, sidebar: true } } },
  // The transport's "More" open in a short window.
  "playback-more": { hash: "#playback/cam-fyr", press: "button.more", sizes: { short: { width: 1366, height: 650 } } },
  // A camera whose name needs the Latin Extended files.
  "playback-extended": "#playback/cam-entry",
  // What the deck's notices say: a card not ready, an NVR's disk, a camera offline.
  "storage-playback": "&disk=cam-door#playback/cam-door",
  "nvr-disk-playback": "&disk=dev-nvr#playback/cam-garage",
  "offline-playback": "&offline=cam-door&fail=day#playback/cam-door",
  // Full screen, with its rail: a recording playing, then F.
  ...(HAS_RECORDING
    ? { "playback-full": { hash: "#playback/cam-fyr", press: "button.row", key: "f", wait: 2000, sizes: { desktop: { width: 1440, height: 900 } } } }
    : {}),
  "playback-calendar": { hash: "#playback/cam-fyr", press: "button.pick" },
  // The frame in each camera's shape: square, 4:3 and panorama.
  "playback-doorbell": "#playback/cam-door",
  "playback-four-three": "#playback/cam-garage",
  "playback-panorama": "#playback/cam-back",
  // The pictures of a camera's events, each thing their board can say.
  "pictures-looking": "&elsewhere=cam-door&slow=day#playback/cam-door",
  "pictures-no-events": "&elsewhere=cam-door&empty=day#playback/cam-door",
  "pictures-asking": "&elsewhere=cam-door&slow=pictures#playback/cam-door",
  "pictures-missing": "&elsewhere=cam-door&fail=pictures#playback/cam-door",
};
const VIEWPORTS = {
  desktop: { width: 1440, height: 900 },
  phone: { width: 390, height: 844 },
};
const MAX_TABS = 160;
// Home Assistant's sidebar, open: the panel starts this far in.
const sidebar = () =>
  document.addEventListener("DOMContentLoaded", () => {
    const style = document.createElement("style");
    style.textContent = "body { padding-left: 256px; box-sizing: border-box }";
    document.head.append(style);
  });

// In the page: the focused element, down through the shadow roots, as a path
// of tag[aria-label]; and an element found through every shadow root.
const DEEP = `
  window.__focused = () => {
    const path = [];
    for (let el = document.activeElement; el; el = el.shadowRoot?.activeElement)
      path.push(el.localName + (el.getAttribute?.("aria-label") ? "[" + el.getAttribute("aria-label") + "]" : ""));
    return path.join(" > ");
  };
  window.__find = (selector, root = document) => {
    const hit = root.querySelector(selector);
    if (hit) return hit;
    for (const el of root.querySelectorAll("*")) {
      const found = el.shadowRoot && window.__find(selector, el.shadowRoot);
      if (found) return found;
    }
    return null;
  };
`;

/**
 * What the keyboard must keep, proved in the browser (a unit test does not
 * lay out, slot or focus as a browser does). Each returns its failures.
 */
const KEYBOARD = {
  /** After a camera is chosen (a digit, Enter in the picker, a press), the keyboard is on its chip. */
  "camera chosen": async (page) => {
    const failures = [];
    for (const route of ["digit", "enter", "press"]) {
      await page.goto(`${page.__origin}/index.html?admin=0#playback/cam-fyr`);
      await page.waitForTimeout(1200);
      if (route === "digit") await page.keyboard.press("3");
      if (route === "enter") {
        await page.evaluate(() => window.__find('[role="radio"][tabindex="0"]').focus());
        await page.keyboard.press("ArrowRight");
        await page.keyboard.press("Enter");
      }
      if (route === "press") {
        const r = await page.evaluate(() => window.__find('[role="radio"][aria-checked="false"]').getBoundingClientRect().toJSON());
        await page.mouse.click(r.x + r.width / 2, r.y + r.height / 2);
      }
      await page.waitForTimeout(1200);
      const focused = await page.evaluate(() => window.__focused());
      const chosen = await page.evaluate(() => window.__find('[role="radio"][aria-checked="true"]')?.getAttribute("aria-label"));
      if (!focused.endsWith(`button[${chosen}]`)) failures.push(`${route}: the focus is on ${focused}, not the chosen camera (${chosen})`);
    }
    return failures;
  },
  /**
   * F from the timeline, the calendar or the transport: the keyboard goes to
   * the picture, and back where it was on leaving; a digit does not change
   * the camera meanwhile.
   */
  "full screen": async (page) => {
    const failures = [];
    const from = {
      timeline: () => window.__find("rv-timeline").shadowRoot.querySelector("canvas").focus(),
      transport: () => window.__find(".toolbar button.play").focus(),
      calendar: () => window.__find(".day-nav .pick").focus(),
    };
    for (const [name, focus] of Object.entries(from)) {
      await page.goto(`${page.__origin}/index.html?admin=0#playback/cam-fyr`);
      await page.waitForTimeout(1200);
      await page.evaluate(focus);
      const before = await page.evaluate(() => window.__focused());
      await page.keyboard.press("f");
      await page.waitForTimeout(400);
      const inside = await page.evaluate(() => window.__focused());
      if (!inside.includes("rv-player > div[")) failures.push(`${name}: in full screen the focus is on ${inside}`);
      await page.keyboard.press("3");
      await page.waitForTimeout(400);
      if (!(await page.evaluate(() => location.hash)).endsWith("cam-fyr")) failures.push(`${name}: a digit changed the camera in full screen`);
      await page.keyboard.press("f");
      await page.waitForTimeout(400);
      const after = await page.evaluate(() => window.__focused());
      if (after !== before) failures.push(`${name}: after full screen the focus is on ${after}, not ${before}`);
    }
    return failures;
  },
  /** The calendar's panel keeps Tab (both ways) inside it while it is open. */
  "calendar tab": async (page) => {
    const failures = [];
    await page.goto(`${page.__origin}/index.html?admin=0#playback/cam-fyr`);
    await page.waitForTimeout(1200);
    await page.evaluate(() => window.__find(".day-nav .pick").focus());
    await page.keyboard.press("Enter");
    await page.waitForTimeout(400);
    for (const key of ["Tab", "Tab", "Tab", "Tab", "Shift+Tab", "Shift+Tab", "Shift+Tab", "Shift+Tab", "Shift+Tab"]) {
      await page.keyboard.press(key);
      const inside = await page.evaluate(() => {
        const panel = window.__find(".day-panel");
        let el = document.activeElement;
        const path = [el];
        while (el?.shadowRoot?.activeElement) path.push((el = el.shadowRoot.activeElement));
        return Boolean(panel) && path.some((n) => panel.contains(n));
      });
      if (!inside) {
        failures.push(`${key} left the open calendar (${await page.evaluate(() => window.__focused())})`);
        break;
      }
    }
    return failures;
  },
};

function serve() {
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, "http://localhost");
    const file = path.join(ROOT, decodeURIComponent(url.pathname === "/" ? "/index.html" : url.pathname));
    if (!file.startsWith(ROOT) || !fs.existsSync(file)) {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, { "content-type": TYPES[path.extname(file)] ?? "application/octet-stream" });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((resolve) => server.listen(0, "127.0.0.1", () => resolve(server)));
}

/** axe's WCAG 2.1 AA rules over the page, shadow roots included. */
async function axe(page) {
  await page.addScriptTag({ path: AXE });
  return page.evaluate(async () => {
    const result = await window.axe.run(document, {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] },
      resultTypes: ["violations"],
    });
    return result.violations.map((v) => ({
      id: v.id,
      impact: v.impact,
      help: v.help,
      nodes: v.nodes.map((n) => ({ target: n.target.flat().join(" > "), summary: n.failureSummary })),
    }));
  });
}

/** What Tab reaches, in order: each element's name and role, and whether its focus shows. */
async function tabWalk(page) {
  const cdp = await page.context().newCDPSession(page);
  await page.evaluate(() => {
    document.activeElement?.blur?.();
  });
  const seen = [];
  for (let i = 0; i < MAX_TABS; i += 1) {
    await page.keyboard.press("Tab");
    // The browser's own accessible name and role of the focused element (through shadow roots).
    const { result } = await cdp.send("Runtime.evaluate", {
      expression: "(() => { let el = document.activeElement; while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement; return el; })()",
    });
    let ax = { name: "", role: "" };
    if (result.objectId) {
      const { node } = await cdp.send("DOM.describeNode", { objectId: result.objectId });
      const { nodes } = await cdp.send("Accessibility.getPartialAXTree", { backendNodeId: node.backendNodeId, fetchRelatives: false });
      const own = nodes.find((n) => n.backendDOMNodeId === node.backendNodeId) ?? nodes[0];
      ax = { name: own?.name?.value ?? "", role: own?.role?.value ?? "" };
    }
    const info = await page.evaluate(() => {
      let el = document.activeElement;
      while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement;
      if (!el || el === document.body) return null;
      const style = getComputedStyle(el);
      const outline = style.outlineStyle !== "none" && parseFloat(style.outlineWidth) > 0;
      const ring = style.boxShadow !== "none";
      // A ring drawn on an overlay over the element's children (the Playback picture's, over its video).
      const after = getComputedStyle(el, "::after");
      const overlay =
        after.content !== "none" && after.visibility === "visible" && after.borderTopStyle !== "none" && parseFloat(after.borderTopWidth) > 0;
      // A path to tell the elements apart, through their shadow hosts.
      const parts = [];
      for (let node = el; node; ) {
        parts.unshift(node.tagName.toLowerCase() + (node.className && typeof node.className === "string" ? `.${node.className.trim().split(/\s+/).join(".")}` : ""));
        const root = node.getRootNode();
        node = node.parentElement ?? (root instanceof ShadowRoot ? root.host : null);
        if (parts.length > 3) break;
      }
      return {
        key: parts.join(" > "),
        tag: el.tagName.toLowerCase(),
        visible: outline || ring || overlay,
        rect: el.getBoundingClientRect().toJSON(),
      };
    });
    if (!info) break;
    info.role = ax.role;
    info.name = ax.name.replace(/\s+/g, " ").trim().slice(0, 80);
    const id = `${info.key}|${info.name}|${Math.round(info.rect.x)},${Math.round(info.rect.y)}`;
    if (seen.some((s) => s.id === id)) break; // round the page
    seen.push({ id, ...info });
  }
  return seen;
}

async function main() {
  const server = await serve();
  const origin = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch();
  let failures = 0;
  if (!HAS_RECORDING) console.log("playback-playing not checked: no media/recording.mp4 (run frontend/preview/make-media.sh before the build)");
  try {
    for (const [name, view] of Object.entries(VIEWS)) {
      if (ONLY && !ONLY.includes(name)) continue;
      const { hash, press, key, wait = 500, sizes = VIEWPORTS } = typeof view === "string" ? { hash: view, press: undefined } : view;
      for (const theme of ["light", "dark"]) {
        for (const [size, viewport] of Object.entries(sizes)) {
          const page = await browser.newPage({ viewport: { width: viewport.width, height: viewport.height }, timezoneId: ZONE });
          if (viewport.sidebar) await page.addInitScript(sidebar);
          const errors = [];
          page.on("pageerror", (err) => errors.push(String(err)));
          await page.clock.setFixedTime(new Date(NOW));
          await page.goto(`${origin}/index.html?theme=${theme}${hash}`);
          await page.waitForTimeout(hash.includes("fail=tiles") ? 6000 : 1500);
          if (press) {
            // The keyboard's way in: focus it, then Enter.
            await page.locator(press).first().focus();
            await page.keyboard.press("Enter");
            await page.waitForTimeout(wait);
          }
          if (key) {
            await page.keyboard.press(key);
            await page.waitForTimeout(800);
          }
          const where = `${name} · ${theme} · ${size}`;
          const violations = await axe(page);
          for (const v of violations) {
            failures += 1;
            console.log(`✗ ${where}: ${v.id} (${v.impact}) ${v.help}`);
            for (const n of v.nodes.slice(0, 6)) console.log(`    ${n.target}\n      ${n.summary.split("\n").slice(0, 3).join(" ")}`);
            if (v.nodes.length > 6) console.log(`    … and ${v.nodes.length - 6} more`);
          }
          // The keyboard: once per view (the order does not change with the theme).
          if (theme === "light" && !press) {
            const tabs = await tabWalk(page);
            const unnamed = tabs.filter((t) => !t.name);
            const hidden = tabs.filter((t) => !t.visible);
            for (const t of unnamed) {
              failures += 1;
              console.log(`✗ ${where}: Tab reaches ${t.key} with no name`);
            }
            for (const t of hidden) {
              failures += 1;
              console.log(`✗ ${where}: Tab reaches ${t.key} ("${t.name}") without showing it`);
            }
            if (SHOW_TABS) {
              console.log(`  ${where}: ${tabs.length} stops`);
              for (const t of tabs) console.log(`    ${t.role ?? t.tag}: ${t.name || "(no name)"}${t.visible ? "" : " [focus not shown]"}`);
            }
          }
          for (const e of errors) {
            failures += 1;
            console.log(`✗ ${where}: page error ${e}`);
          }
          await page.close();
        }
      }
      console.log(`checked ${name}`);
    }
    for (const [name, check] of Object.entries(KEYBOARD)) {
      if (ONLY && !ONLY.includes("keyboard") && !ONLY.includes(name)) continue;
      for (const [size, viewport] of Object.entries(VIEWPORTS)) {
        const page = await browser.newPage({ viewport, timezoneId: ZONE });
        page.__origin = origin;
        await page.clock.setFixedTime(new Date(NOW));
        await page.addInitScript(DEEP);
        for (const problem of await check(page)) {
          failures += 1;
          console.log(`✗ keyboard · ${name} · ${size}: ${problem}`);
        }
        await page.close();
      }
      console.log(`checked keyboard: ${name}`);
    }
  } finally {
    await browser.close();
    server.close();
  }
  console.log(failures ? `${failures} accessibility problems` : "No accessibility problems found");
  if (failures) process.exitCode = 1;
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
