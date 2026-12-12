// Screenshots of the design preview (frontend/preview, built into
// frontend/.preview by `npx vite build -c vite.preview.config.ts`): every
// view, light and dark, at desktop (1440) and phone (390) width.
//
//   node scripts/preview_capture.cjs <out-dir> [view ...]
//   node scripts/preview_capture.cjs <out-dir> errors
//   node scripts/preview_capture.cjs docs/images guide
//
// A view is one of the names below, or any hash (#device/cam-fyl/live), after
// the preview's query if any (&offline=cam-dogs#device/cam-dogs/live).
// Views: live (home), events, devices, overview, live-tab, settings, playback,
// playback-home (the Playback tab with no camera in the address), live-check,
// event-pictures (a camera whose recordings are kept where they cannot be played),
// continuous-playback (a camera recording around the clock),
// playback-loading (a day being read), playback-empty-day (nothing recorded),
// playback-unknown (an address whose camera Home Assistant no longer has),
// playback-starting (a recording asked for, not yet playing), playback-playing
// (the synthetic recording playing, from the newest event),
// dashboard (the Reolink camera card on a dashboard, and its editor),
// playback-short (a short laptop window, 1366×650), playback-landscape (a phone
// held sideways, 844×390), playback-full (full screen, with its rail),
// playback-calendar (the day button's calendar open), playback-sidebar
// (Home Assistant's sidebar open), playback-more ("More" open in a short
// window), playback-extended (a camera with a Latin Extended name), playback-doorbell,
// playback-four-three and playback-panorama (the frame in each camera's shape),
// pictures-looking, pictures-no-events, pictures-asking and pictures-missing
// (what the board of a camera's event pictures says).
// `errors` takes every error state instead (ERRORS below; one may be named too). `guide` takes the
// user docs' pictures (GUIDE below): light, as JPEGs, each at its own size.
// The pictures and the recording are synthetic (frontend/preview/make-media.sh).
// Every capture's clock is the preview's own now (NOW), in its time zone.
const { chromium } = require("playwright");
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..", "frontend", ".preview");
// The preview's now (fake-hass.ts NOW) and Home Assistant's time zone there.
const NOW = "2026-10-27T21:24:13-05:00";
const ZONE = "America/Chicago";
// A view is a hash, or a hash and what to do before the picture: "pick" chooses
// the newest event in Playback's list (it starts playing), "full" does that and
// then presses F (full screen), "calendar" opens the day button's calendar. A
// view with `sizes` is taken at those windows instead of VIEWPORTS'.
const VIEWS = {
  live: "",
  events: "#events",
  devices: "#devices",
  overview: "#device/cam-fyr/overview",
  "live-tab": "#device/cam-fyr/live",
  settings: "#device/cam-fyr/settings",
  playback: "#playback/cam-fyr",
  "playback-home": "#playback",
  "live-check": "#live-check",
  "event-pictures": "&elsewhere=cam-door#playback/cam-door",
  "playback-loading": "&slow=day#playback/cam-fyr",
  "playback-empty-day": "&empty=day#playback/cam-fyr",
  // An address whose camera Home Assistant no longer has.
  "playback-unknown": "#playback/cam-gone",
  "playback-starting": { hash: "&slow=play#playback/cam-fyr", then: "pick" },
  "playback-playing": { hash: "#playback/cam-fyr", then: "pick" },
  dashboard: "&dashboard=1",
  "playback-short": { hash: "#playback/cam-fyr", sizes: { short: { width: 1366, height: 650, deviceScaleFactor: 1 } } },
  "playback-landscape": {
    hash: "#playback/cam-fyr",
    sizes: {
      landscape: { width: 844, height: 390, deviceScaleFactor: 2 },
      "landscape-667": { width: 667, height: 375, deviceScaleFactor: 2 },
      "landscape-932": { width: 932, height: 430, deviceScaleFactor: 2 },
    },
  },
  // Home Assistant's sidebar open beside the panel (256 px of the window).
  "playback-sidebar": { hash: "#playback/cam-fyr", sizes: { sidebar: { width: 1280, height: 720, deviceScaleFactor: 1, sidebar: true } } },
  // The transport's "More" open in a short window.
  "playback-more": { hash: "#playback/cam-fyr", then: "more", sizes: { short: { width: 1366, height: 650, deviceScaleFactor: 1 } } },
  // A camera whose name needs the Latin Extended files.
  "playback-extended": "#playback/cam-entry",
  "playback-full": { hash: "#playback/cam-fyr", then: "full", sizes: { desktop: { width: 1440, height: 900, deviceScaleFactor: 1 } } },
  "playback-calendar": { hash: "#playback/cam-fyr", then: "calendar" },
  "playback-doorbell": { hash: "#playback/cam-door", then: "pick" },
  "playback-four-three": "#playback/cam-garage",
  "playback-panorama": "#playback/cam-back",
  // The pictures of a camera's events, each thing their board can say.
  "pictures-looking": "&elsewhere=cam-door&slow=day#playback/cam-door",
  "pictures-no-events": "&elsewhere=cam-door&empty=day#playback/cam-door",
  "pictures-asking": "&elsewhere=cam-door&slow=pictures#playback/cam-door",
  "pictures-missing": "&elsewhere=cam-door&fail=pictures#playback/cam-door",
};
// Every error state the panel has (Phase 4 step 4), as the preview shows them.
const ERRORS = {
  "offline-board": "&offline=cam-dogs,cam-garage",
  "tile-errors": "&fail=tiles",
  "board-error": "&fail=board,events",
  "storage-playback": "&disk=cam-door#playback/cam-door",
  "storage-overview": "&disk=cam-door#device/cam-door/overview",
  "nvr-disk-playback": "&disk=dev-nvr#playback/cam-garage",
  "no-recordings": "#playback/cam-laundry",
  // A camera recording around the clock (the NVR's usual set-up).
  "continuous-playback": "#playback/cam-garage",
  "day-error": "&fail=day#playback/cam-fyr",
  // A recording that will not start: said in the banner and on the board.
  "failed-start": { hash: "&fail=play#playback/cam-fyr", then: "pick" },
  "offline-playback": "&offline=cam-door&fail=day#playback/cam-door",
  "changed-board": "&degraded=changed",
  "changed-devices": "&degraded=changed#devices",
  "changed-playback": "&degraded=changed#playback/cam-fyr",
  "stopped-board": "&degraded=stopped",
  "none-board": "&degraded=none",
  "devices-error": "&fail=devices#devices",
};
// The pictures in docs/user-guide.md and docs/troubleshooting.md: the view,
// and the window it is seen in (the part of the page in it).
const GUIDE = {
  "live-board": { hash: "", width: 1200, height: 760 },
  "live-board-phone": { hash: "", width: 390, height: 844, scale: 2 },
  events: { hash: "#events", width: 1200, height: 700 },
  devices: { hash: "#devices", width: 1200, height: 1360 },
  playback: { hash: "#playback/cam-fyr", width: 1200, height: 860 },
  "needs-an-update": { hash: "&degraded=changed", width: 1200, height: 420 },
  "sd-card-not-ready": { hash: "&disk=cam-door#playback/cam-door", width: 1200, height: 860 },
};
// Home Assistant's sidebar, open: the panel starts 256 px in.
const sidebar = () =>
  document.addEventListener("DOMContentLoaded", () => {
    const style = document.createElement("style");
    style.textContent = "body { padding-left: 256px; box-sizing: border-box }";
    document.head.append(style);
  });
const VIEWPORTS = {
  desktop: { width: 1440, height: 900, deviceScaleFactor: 1 },
  mobile: { width: 390, height: 844, deviceScaleFactor: 2 },
};
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".jpg": "image/jpeg", ".json": "application/json", ".woff2": "font/woff2", ".mp4": "video/mp4" };

function serve() {
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, "http://localhost");
    const file = path.join(ROOT, decodeURIComponent(url.pathname === "/" ? "/index.html" : url.pathname));
    if (!file.startsWith(ROOT) || !fs.existsSync(file)) {
      res.writeHead(404).end();
      return;
    }
    const type = TYPES[path.extname(file)] ?? "application/octet-stream";
    // Ranges, as a video element asks for them.
    const size = fs.statSync(file).size;
    const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range ?? "");
    if (range) {
      const start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
      const end = range[1] && range[2] ? Math.min(size - 1, Number(range[2])) : size - 1;
      res.writeHead(206, { "content-type": type, "accept-ranges": "bytes", "content-range": `bytes ${start}-${end}/${size}`, "content-length": end - start + 1 });
      fs.createReadStream(file, { start, end }).pipe(res);
      return;
    }
    res.writeHead(200, { "content-type": type, "accept-ranges": "bytes", "content-length": size });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((resolve) => server.listen(0, "127.0.0.1", () => resolve(server)));
}

/** What a view does before its picture (see VIEWS). */
async function act(page, then) {
  if (!then) return;
  await page.evaluate((what) => {
    const find = (root, selector) => {
      const hit = root.querySelector(selector);
      if (hit) return hit;
      for (const el of root.querySelectorAll("*")) {
        const found = el.shadowRoot && find(el.shadowRoot, selector);
        if (found) return found;
      }
      return null;
    };
    if (what === "pick" || what === "full") find(document, "rv-event-list")?.shadowRoot?.querySelector("button.row")?.click();
    if (what === "calendar") find(document, "button.pick")?.click();
    if (what === "more") find(document, "button.more")?.click();
  }, then);
  // A start, and a second of the recording.
  await page.waitForTimeout(then === "calendar" || then === "more" ? 400 : 2000);
  if (then === "full") {
    await page.keyboard.press("f");
    await page.waitForTimeout(800);
    // The pointer over the picture: its chrome and the rail show.
    await page.mouse.move(700, 400);
    await page.waitForTimeout(300);
  }
}

async function main() {
  const [out = "preview-shots", ...wanted] = process.argv.slice(2);
  fs.mkdirSync(out, { recursive: true });
  const server = await serve();
  const origin = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch();
  const errors = [];
  try {
    if (wanted.length === 1 && wanted[0] === "guide") {
      for (const [name, shot] of Object.entries(GUIDE)) {
        const page = await browser.newPage({ viewport: { width: shot.width, height: shot.height }, deviceScaleFactor: shot.scale ?? 1, timezoneId: ZONE });
        page.on("pageerror", (err) => errors.push(`${name}: ${err}`));
        await page.clock.setFixedTime(new Date(NOW));
        await page.goto(`${origin}/index.html?theme=light${shot.hash}`);
        await page.waitForTimeout(1500);
        await act(page, shot.then);
        const file = path.join(out, `${name}.jpg`);
        await page.screenshot({ path: file, type: "jpeg", quality: 82 });
        await page.close();
        console.log(file);
      }
    }
    const views =
      wanted.length === 1 && wanted[0] === "guide"
        ? []
        : wanted.length === 1 && wanted[0] === "errors"
        ? Object.entries(ERRORS)
        : wanted.length
          ? wanted.map((view) => [view.replace(/^#/, "").replace(/[/&=,]/g, "-"), VIEWS[view] ?? ERRORS[view] ?? view])
          : Object.entries(VIEWS);
    for (const [name, view] of views) {
      const { hash, then, sizes = VIEWPORTS } = typeof view === "string" ? { hash: view } : view;
      for (const theme of ["light", "dark"]) {
        for (const [size, viewport] of Object.entries(sizes)) {
          const page = await browser.newPage({ viewport: { width: viewport.width, height: viewport.height }, deviceScaleFactor: viewport.deviceScaleFactor, timezoneId: ZONE });
          if (viewport.sidebar) await page.addInitScript(sidebar);
          page.on("pageerror", (err) => errors.push(`${name}/${theme}/${size}: ${err}`));
          // The preview's day, not today's date: the calendar, the strip and the now line as designed.
          await page.clock.setFixedTime(new Date(NOW));
          await page.goto(`${origin}/index.html?theme=${theme}${hash}`);
          // Long enough for a failing tile to give up its first try.
          await page.waitForTimeout(hash.includes("fail=tiles") ? 6000 : 1500);
          await act(page, then);
          const file = path.join(out, `${name}-${theme}-${size}.png`);
          await page.screenshot({ path: file, fullPage: true });
          await page.close();
          console.log(file);
        }
      }
    }
  } finally {
    await browser.close();
    server.close();
  }
  if (errors.length) console.log(`page errors:\n${errors.join("\n")}`);
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
