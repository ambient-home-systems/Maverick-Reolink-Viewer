// The panel's type, Barlow, draws basic Latin, Latin accents and a few marks
// (DESIGN.md, Typography). Any other character would fall back to another
// face: arrows, ticks and menus come from icons.ts, said in words, and a path
// is "Settings > Devices & services". The playback and live checks' reports
// (and the learning check's, to paste) are plain text shown in a monospace
// `pre.report`: they keep their marks.
import { readFileSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

/** The marks Barlow draws beyond ASCII, besides accented Latin letters. */
const ALLOWED = new Set(["·", "…", "×", "–", "—", "“", "”", "°", "±"]);
/** Accented Latin letters: Latin-1's and Latin Extended-A's and -B's letters (not × or ÷). */
const ACCENTED = /^[\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u024F]$/u;
/** The report files, by name. */
const REPORTS = new Set(["playback/check.ts", "playback/check-util.ts", "live/check.ts", "components/learning-check.ts"]);

function sources(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sources(path);
    return /\.(ts|css)$/.test(entry.name) && !entry.name.endsWith(".test.ts") ? [path] : [];
  });
}

/** Each character outside basic Latin and the allowed marks, as "file:line 'c'". */
function strayGlyphs(path: string, text: string): string[] {
  const found: string[] = [];
  text.split("\n").forEach((line, index) => {
    for (const char of line) {
      if (char.charCodeAt(0) < 128 || ALLOWED.has(char) || ACCENTED.test(char)) continue;
      found.push(`${path}:${String(index + 1)} '${char}' (U+${char.codePointAt(0)?.toString(16).toUpperCase().padStart(4, "0") ?? ""})`);
    }
  });
  return found;
}

describe("the panel's characters", () => {
  it("are ones Barlow draws, outside the reports", () => {
    const root = __dirname;
    const files = sources(root).filter((path) => !REPORTS.has(relative(root, path).split("\\").join("/")));
    expect(files.length).toBeGreaterThan(50);
    const stray = files.flatMap((path) => strayGlyphs(relative(root, path), readFileSync(path, "utf8")));
    expect(stray).toEqual([]);
  });

  it("finds an arrow, a tick and a menu's dots, and lets accents and the allowed marks be", () => {
    expect(strayGlyphs("x.ts", "Settings → Devices ✓ ⋮")).toHaveLength(3);
    expect(strayGlyphs("x.ts", "Wejście główne · 2 × 2 – “Café” … ±1 °C — 0.5×")).toEqual([]);
  });

  it("knows every report file it exempts", () => {
    for (const name of REPORTS) expect(() => readFileSync(join(__dirname, name), "utf8")).not.toThrow();
  });
});
