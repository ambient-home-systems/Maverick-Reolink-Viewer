// The type scale (DESIGN.md): six sizes, so a page's steps stay clear.
import { describe, expect, it } from "vitest";

const SCALE = [13, 15, 17, 22, 28, 32];

// The dashboard cards' editors are set in Home Assistant's own type.
const SOURCES = import.meta.glob<string>(["./**/*.ts", "!./**/*.test.ts", "!./card/*editor.ts"], {
  query: "?raw",
  import: "default",
  eager: true,
});

describe("the type scale", () => {
  it("has no size of its own anywhere", () => {
    const stray: string[] = [];
    let seen = 0;
    for (const [file, text] of Object.entries(SOURCES)) {
      for (const [, size = ""] of text.matchAll(/font-size: ([\d.]+px)/g)) {
        seen += 1;
        if (!SCALE.includes(parseFloat(size))) stray.push(`${file}: ${size}`);
      }
    }
    expect(seen).toBeGreaterThan(50);
    expect(stray).toEqual([]);
  });
});
