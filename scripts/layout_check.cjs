// The Playback page's layout, measured in the design preview (frontend/.preview,
// built by `npx vite build -c vite.preview.config.ts`) at every window size a
// person meets: phones held both ways, short laptop windows, a laptop with
// Home Assistant's sidebar open, tablets and full desktops. Fails on what the
// layout promises (Phase 18):
//
// - no size scrolls sideways;
// - a full desktop or a short window does not scroll down for a non-admin;
// - on a phone held sideways, Play, the timeline and the day button are each
//   the control under their own centre (nothing covers them) without scrolling;
// - in two columns the deck's top and height are the same for every camera and
//   every state (a notice, a failed start);
// - the transport's actions (picture in picture, save, download) are in its row,
//   not over the timeline;
// - the "More" menu, open in a short window, does not grow the page.
//
//   cd frontend && NODE_PATH="$(npm root -g)" node ../scripts/layout_check.cjs [--shots <dir>] [--only <check>]
//
// With --shots, a viewport-only picture of each size, light and dark.
const { chromium } = require("playwright");
const fs = require("node:fs");
const path = require("node:path");
const { serve, NOW, ZONE } = require("./preview_serve.cjs");

const SIDEBAR_PX = 256;
// name: [width, height, { sidebar, scale }]
const SIZES = {
  "landscape-844": [844, 390, { scale: 2 }],
  "landscape-932": [932, 430, { scale: 2 }],
  "landscape-915": [915, 412, { scale: 2 }],
  "landscape-667": [667, 375, { scale: 2 }],
  "landscape-568": [568, 320, { scale: 2 }],
  "short-1366x650": [1366, 650],
  "short-1280x720": [1280, 720],
  "short-1440x600": [1440, 600],
  // Not promised to fit (they may scroll), but nothing may overlap.
  "short-960x700": [960, 700],
  "short-900x650": [900, 650],
  "sidebar-1280x720": [1280, 720, { sidebar: true }],
  "sidebar-1024x768": [1024, 768, { sidebar: true }],
  "tablet-1024x768": [1024, 768],
  "tablet-820x1180": [820, 1180],
  "tablet-800x600": [800, 600],
  "desktop-1440x900": [1440, 900],
  "desktop-1920x1080": [1920, 1080],
  "desktop-1536x864": [1536, 864],
  "desktop-1366x768": [1366, 768],
  "phone-390": [390, 844, { scale: 2 }],
  "phone-375": [375, 812, { scale: 2 }],
  "phone-360": [360, 780, { scale: 2 }],
  "phone-320": [320, 640, { scale: 2 }],
};
// Sizes whose page must not scroll down for a non-admin.
const NO_SCROLL = ["short-1366x650", "short-1280x720", "short-1440x600", "sidebar-1280x720", "desktop-1440x900", "desktop-1920x1080", "desktop-1536x864", "desktop-1366x768"];
// Every camera of the preview, and the states the deck must not move for.
const CAMERAS = ["cam-fyr", "cam-fyl", "cam-door", "cam-dogs", "cam-garage", "cam-back", "cam-laundry", "cam-hall", "cam-entry"];
const STATES = {
  idle: "#playback/cam-fyr",
  storage: "&disk=cam-door#playback/cam-door",
  "nvr-disk": "&disk=dev-nvr#playback/cam-garage",
  "day-error": "&fail=day#playback/cam-fyr",
  "failed-start": { hash: "&fail=play#playback/cam-fyr", then: "pick" },
  reading: "&slow=day#playback/cam-fyr",
  "empty-day": "&empty=day#playback/cam-fyr",
  playing: { hash: "#playback/cam-fyr", then: "pick" },
};

// In the page: a query through every shadow root, and the element under a point.
const HELPERS = () => {
  const find = (root, selector) => {
    const hit = root.querySelector(selector);
    if (hit) return hit;
    for (const el of root.querySelectorAll("*")) {
      const found = el.shadowRoot && find(el.shadowRoot, selector);
      if (found) return found;
    }
    return null;
  };
  window.__find = (selector) => find(document, selector);
  window.__hit = (x, y) => {
    let el = document.elementFromPoint(x, y);
    while (el?.shadowRoot) {
      const inner = el.shadowRoot.elementFromPoint(x, y);
      if (!inner || inner === el) break;
      el = inner;
    }
    return el;
  };
  /** `el` is `target` or inside it (across shadow roots). */
  window.__within = (el, target) => {
    for (let n = el; n; n = n.parentNode ?? n.host) if (n === target) return true;
    return false;
  };
  window.__rect = (selector) => {
    const el = window.__find(selector);
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) };
  };
};

async function open(browser, origin, size, hash, { admin = false, theme = "light" } = {}) {
  const [width, height, opts = {}] = SIZES[size];
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: opts.scale ?? 1, timezoneId: ZONE, hasTouch: (opts.scale ?? 1) > 1 });
  await page.clock.setFixedTime(new Date(NOW));
  await page.addInitScript(HELPERS);
  if (opts.sidebar) {
    await page.addInitScript((px) => {
      document.addEventListener("DOMContentLoaded", () => {
        const style = document.createElement("style");
        style.textContent = `body { padding-left: ${px}px }`;
        document.head.append(style);
      });
    }, SIDEBAR_PX);
  }
  await page.goto(`${origin}/index.html?theme=${theme}${admin ? "" : "&admin=0"}${hash}`);
  await page.waitForTimeout(1200);
  return page;
}

async function act(page, then) {
  if (then === "pick") {
    await page.evaluate(() => window.__find("rv-event-list")?.shadowRoot?.querySelector("button.row")?.click());
    await page.waitForTimeout(1500);
  }
}

/** The page's scroll and the Playback page's parts. */
function measure(page) {
  return page.evaluate(() => {
    const doc = document.scrollingElement;
    const pick = (selector) => window.__rect(selector);
    return {
      scrollX: doc.scrollWidth - window.innerWidth,
      scrollY: doc.scrollHeight - window.innerHeight,
      picture: pick("rv-player") ?? pick(".frame"),
      board: pick(".picture"),
      head: pick(".board-head"),
      deck: pick(".deck"),
      events: pick("section.events"),
      play: pick(".toolbar button.play"),
      timeline: pick("rv-timeline"),
      actions: pick(".toolbar .secondary"),
      day: pick(".day-nav .pick"),
      firstRow: pick("rv-event-list") && (() => {
        const row = window.__find("rv-event-list").shadowRoot.querySelector("button.row");
        if (!row) return null;
        const r = row.getBoundingClientRect();
        return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) };
      })(),
    };
  });
}

/** The deck's visible controls (buttons, the zoom's span, the clock) that overlap another. */
function overlaps(page) {
  return page.evaluate(() => {
    const deck = window.__find(".deck");
    if (!deck) return [];
    const root = deck.getRootNode();
    const items = [...root.querySelectorAll(".deck button, .deck .action, .deck .zoom .span, .deck .clock")]
      .filter((el) => !el.closest(".secondary") || el.checkVisibility())
      .filter((el) => !el.closest(".day-panel"))
      .map((el) => ({ el, r: el.getBoundingClientRect() }))
      .filter(({ r }) => r.width > 0 && r.height > 0);
    const name = (el) => el.getAttribute("aria-label") ?? el.className ?? el.tagName;
    const out = [];
    for (let i = 0; i < items.length; i += 1) {
      for (let j = i + 1; j < items.length; j += 1) {
        const a = items[i];
        const b = items[j];
        if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
        const x = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left);
        const y = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
        if (x > 0.5 && y > 0.5) out.push(`${name(a.el)} / ${name(b.el)} (${Math.round(x)}px)`);
      }
    }
    return out;
  });
}

/** Each control is what its own centre hits (nothing covers it), within the window. */
function reachable(page, selectors, scroll = false) {
  return page.evaluate(({ selectors, scroll }) => {
    const out = {};
    for (const [name, selector] of Object.entries(selectors)) {
      const el = selector === "row" ? window.__find("rv-event-list")?.shadowRoot?.querySelector("button.row") : window.__find(selector);
      if (!el) {
        out[name] = "missing";
        continue;
      }
      if (scroll) el.scrollIntoView({ block: "center" });
      const r = el.getBoundingClientRect();
      const x = r.x + r.width / 2;
      const y = r.y + r.height / 2;
      if (x < 0 || y < 0 || x > window.innerWidth || y > window.innerHeight) {
        out[name] = `off screen at ${Math.round(x)},${Math.round(y)}`;
        continue;
      }
      const hit = window.__hit(x, y);
      out[name] = window.__within(hit, el) ? "ok" : `covered by ${hit?.tagName.toLowerCase()}.${String(hit?.className?.baseVal ?? hit?.className ?? "")}`;
    }
    return out;
  }, { selectors, scroll });
}

async function main() {
  const args = process.argv.slice(2);
  const shots = args.includes("--shots") ? args[args.indexOf("--shots") + 1] : undefined;
  const only = args.includes("--only") ? args[args.indexOf("--only") + 1] : undefined;
  if (shots) fs.mkdirSync(shots, { recursive: true });
  const server = await serve();
  const origin = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch();
  const failures = [];
  const fail = (what) => {
    failures.push(what);
    console.log(`  FAIL ${what}`);
  };
  try {
    if (!only || only === "sizes") {
      console.log("sizes (non-admin, the front yard idle):");
      for (const size of Object.keys(SIZES)) {
        const page = await open(browser, origin, size, "#playback/cam-fyr");
        const m = await measure(page);
        const pic = m.picture ? `${m.picture.w}×${m.picture.h} at ${m.picture.x},${m.picture.y}` : "none";
        const ev = m.events ? `${m.events.w} at ${m.events.x},${m.events.y}` : "none";
        console.log(`${size.padEnd(18)} scroll ${m.scrollX}/${m.scrollY}  picture ${pic}  deck ${m.deck?.y}+${m.deck?.h}  events ${ev}  row ${m.firstRow ? `${m.firstRow.y}` : "-"}`);
        if (m.scrollX > 0) fail(`${size}: scrolls sideways by ${m.scrollX}px`);
        const clash = await overlaps(page);
        if (clash.length) fail(`${size}: the deck's controls overlap: ${clash.join("; ")}`);
        if (m.actions?.w && m.actions.y < m.timeline.y + m.timeline.h) fail(`${size}: the transport's actions are over the timeline`);
        if (NO_SCROLL.includes(size) && m.scrollY > 0) fail(`${size}: scrolls down by ${m.scrollY}px`);
        if (size.startsWith("landscape")) {
          // Two columns (640 px or wider): without scrolling. One column: scrolled to.
          const scroll = SIZES[size][0] < 640;
          const hits = await reachable(page, { play: ".toolbar button.play", timeline: "rv-timeline", day: ".day-nav .pick" }, scroll);
          console.log(`${"".padEnd(18)} reach ${JSON.stringify(hits)}`);
          for (const [name, state] of Object.entries(hits)) if (state !== "ok") fail(`${size}: ${name} ${state}`);
        }
        if (shots) {
          for (const theme of ["light", "dark"]) {
            const p = theme === "light" ? page : await open(browser, origin, size, "#playback/cam-fyr", { theme });
            await p.screenshot({ path: path.join(shots, `${size}-${theme}.png`) });
            if (p !== page) await p.close();
          }
        }
        await page.close();
      }
    }
    if (!only || only === "deck") {
      console.log("the deck in two columns, 1440×900 (every camera, every state):");
      const decks = new Map();
      for (const camera of CAMERAS) {
        const page = await open(browser, origin, "desktop-1440x900", `#playback/${camera}`);
        const m = await measure(page);
        decks.set(`camera ${camera}`, m.deck);
        await page.close();
      }
      for (const [state, view] of Object.entries(STATES)) {
        const { hash, then } = typeof view === "string" ? { hash: view } : view;
        const page = await open(browser, origin, "desktop-1440x900", hash);
        await act(page, then);
        const m = await measure(page);
        decks.set(`state ${state}`, m.deck);
        await page.close();
      }
      const first = decks.get(`camera ${CAMERAS[0]}`);
      for (const [name, deck] of decks) {
        console.log(`${name.padEnd(24)} deck ${deck ? `${deck.y}+${deck.h}` : "none"}`);
        if (name.includes("laundry")) continue; // no recordings: no deck (its board spans the page)
        if (!deck || !first || deck.y !== first.y || deck.h !== first.h) fail(`deck moves for ${name}: ${deck?.y}+${deck?.h} (front yard ${first?.y}+${first?.h})`);
      }
    }
    if (!only || only === "more") {
      console.log("the More menu open in a short window:");
      for (const size of ["short-1366x650", "phone-390"]) {
        const page = await open(browser, origin, size, "#playback/cam-fyr");
        const before = await page.evaluate(() => document.scrollingElement.scrollHeight);
        await page.evaluate(() => window.__find(".toolbar .more")?.click());
        await page.waitForTimeout(200);
        const after = await page.evaluate(() => ({ height: document.scrollingElement.scrollHeight, menu: window.__rect(".secondary") }));
        console.log(`${size.padEnd(18)} page ${before} → ${after.height}  menu ${JSON.stringify(after.menu)}`);
        if (after.height !== before) fail(`${size}: the More menu grows the page by ${after.height - before}px`);
        if (shots) await page.screenshot({ path: path.join(shots, `more-${size}.png`) });
        await page.close();
      }
    }
    if (!only || only === "chips") {
      console.log("the picker's and the filters' chips (a finger's size, scrolled whole into view with their ring):");
      for (const size of ["phone-390", "phone-360", "phone-320", "tablet-820x1180"]) {
        const page = await open(browser, origin, size, "#playback/cam-fyr");
        // Every camera not chosen: at least 44 × 44 on a phone (its number and name).
        const small = await page.evaluate(() =>
          [...window.__find(".picker").querySelectorAll('[role="radio"]:not([aria-checked="true"])')].map((b) => `${Math.round(b.getBoundingClientRect().width)}×${Math.round(b.getBoundingClientRect().height)}`),
        );
        if (size.startsWith("phone") && small.some((s) => s.split("×").some((n) => Number(n) < 44))) fail(`${size}: picker chips ${[...new Set(small)].join(", ")}, under 44 px`);
        /** Focus each with the arrows (or Tab): its ring (4 px round it) inside the scroller's box and the window. */
        const walk = async (row, first, key) => {
          await page.evaluate((sel) => window.__find(sel).focus(), first);
          const cut = [];
          for (let i = 0; i < 12; i += 1) {
            await page.waitForTimeout(350); // a smooth scroll, if any
            const r = await page.evaluate((row) => {
              const scroller = window.__find(row);
              let el = document.activeElement;
              while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement;
              if (!scroller.contains(el)) return null;
              const c = el.getBoundingClientRect();
              const s = scroller.getBoundingClientRect();
              // Where a fade masks the row's edge, the ring must be clear of it.
              const fade = (side) => {
                const mask = getComputedStyle(scroller).maskImage || getComputedStyle(scroller).webkitMaskImage || "none";
                if (mask === "none") return 0;
                if (side === "right" && /transparent\)$|to right.*transparent\)?$/.test(mask)) return 40;
                if (side === "left" && /^linear-gradient\(to right, transparent/.test(mask)) return 40;
                return 0;
              };
              const left = c.left - 4 - Math.max(0, s.left + fade("left"));
              const right = Math.min(window.innerWidth, s.right - fade("right")) - (c.right + 4);
              const top = c.top - 4 - s.top;
              const bottom = s.bottom - (c.bottom + 4);
              return { name: el.getAttribute("aria-label") ?? el.textContent.trim().slice(0, 20), cut: Math.round(Math.min(left, right, top, bottom)) };
            }, row);
            if (!r) break;
            if (r.cut < 0) cut.push(`${r.name} (${-r.cut}px)`);
            await page.keyboard.press(key);
          }
          return cut;
        };
        if (size.startsWith("phone")) {
          const cut = await walk(".picker", '.picker [tabindex="0"]', "ArrowRight");
          if (cut.length) fail(`${size}: picker chips cut when focused: ${cut.join(", ")}`);
        }
        const filterCut = await walk(".filters", ".filters button", "Tab");
        if (filterCut.length) fail(`${size}: filter chips cut when focused: ${filterCut.join(", ")}`);
        console.log(`${size.padEnd(18)} picker ${[...new Set(small)].join(", ")}`);
        await page.close();
      }
    }
    if (!only || only === "calendar") {
      console.log("the calendar's panel (inside the window, the deck's width on a phone, the page still, a press outside only closing it):");
      for (const size of ["sidebar-1024x768", "desktop-1440x900", "short-1366x650", "phone-390", "phone-320", "landscape-844"]) {
        const page = await open(browser, origin, size, "#playback/cam-fyr");
        const before = await page.evaluate(() => window.scrollY);
        await page.evaluate(() => window.__find(".day-nav .pick").click());
        await page.waitForTimeout(500);
        const m = await page.evaluate(() => ({ panel: window.__rect(".day-panel"), deck: window.__rect(".deck"), y: window.scrollY, h: window.innerHeight, w: window.innerWidth }));
        const p = m.panel;
        console.log(`${size.padEnd(18)} panel ${p.w}×${p.h} at ${p.x},${p.y}  scrolled ${m.y - before}  deck ${m.deck.x}+${m.deck.w}`);
        if (p.y < 0 || p.y + p.h > m.h || p.x < 0 || p.x + p.w > m.w) fail(`${size}: the calendar is cut by the window (${p.x},${p.y} ${p.w}×${p.h})`);
        if (m.w <= 600 && !size.startsWith("landscape") && Math.abs(p.w - (m.deck.w - 28)) > 1) fail(`${size}: the calendar is ${p.w} wide, the deck's content ${m.deck.w - 28}`);
        // Scrolled no more than it needed: its foot at the window's (8 px in), or not at all.
        if (m.y !== before && Math.abs(p.y + p.h + 8 - m.h) > 2) fail(`${size}: opening the calendar scrolled the page ${m.y - before}px`);
        if (shots) await page.screenshot({ path: path.join(shots, `calendar-${size}.png`) });
        // A press on the picture closes it, and starts nothing.
        const pic = await page.evaluate(() => window.__rect("rv-player"));
        await page.mouse.click(pic.x + pic.w / 2, pic.y + Math.min(pic.h / 2, 40));
        await page.waitForTimeout(600);
        const after = await page.evaluate(() => ({ open: Boolean(window.__find(".day-panel")), playing: window.__find(".toolbar button.play")?.getAttribute("aria-label"), busy: window.__find(".toolbar button.play")?.getAttribute("aria-busy") }));
        if (after.open) fail(`${size}: a press on the picture did not close the calendar`);
        if (after.playing !== "Play" || after.busy === "true") fail(`${size}: the press that closed the calendar also started the recording`);
        await page.close();
      }
    }
  } finally {
    await browser.close();
    server.close();
  }
  if (failures.length) {
    console.log(`\n${failures.length} failures`);
    process.exitCode = 1;
  } else console.log("\nall layout checks pass");
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
