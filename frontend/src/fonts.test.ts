import { beforeEach, describe, expect, it } from "vitest";

import { FALLBACKS, LATIN_EXT_RANGE, LATIN_RANGE, PRELOADED, fallbackFace, loadFonts, preloadFonts } from "./fonts";

const MODULE = "https://ha.local/reolink_viewer_frontend/reolink-viewer-panel.js";

describe("the panel's fonts", () => {
  beforeEach(() => {
    document.head.innerHTML = "";
  });

  it("gives every face its latin file and its latin-ext file, each with its letters", () => {
    loadFonts(MODULE);
    const css = document.getElementById("reolink-viewer-fonts")?.textContent ?? "";
    for (const [family, weight] of [["barlow", 400], ["barlow", 500], ["barlow", 600], ["barlow-semi-condensed", 500], ["barlow-semi-condensed", 600]]) {
      const url = (name: string) => `url("https://ha.local/reolink_viewer_frontend/fonts/${name}.woff2") format("woff2")`;
      expect(css).toContain(`${url(`${family}-${String(weight)}`)};unicode-range:${LATIN_RANGE};`);
      expect(css).toContain(`${url(`${family}-latin-ext-${String(weight)}`)};unicode-range:${LATIN_EXT_RANGE};`);
    }
    // The latin-ext letters start after Latin-1: a basic Latin name never fetches them.
    expect(LATIN_EXT_RANGE.startsWith("U+0100")).toBe(true);
    loadFonts(MODULE);
    expect(document.querySelectorAll("#reolink-viewer-fonts")).toHaveLength(1);
  });

  it("sets a stand-in to Barlow's width and line", () => {
    const face = fallbackFace(["Barlow Fallback", 400, ["Arial", "Liberation Sans"], 95.04, 94.76, 122.01]).split("\n");
    const src = 'font-family:"Barlow Fallback";font-style:normal;font-weight:400;src:local("Arial"),local("Liberation Sans");';
    expect(face).toEqual([
      `@font-face{${src}size-adjust:95.04%;ascent-override:105.22%;descent-override:21.04%;line-gap-override:0%;}`,
      // The figures and the colon on their own scale, the line the same: 1.0 and 0.2 of Barlow's em.
      `@font-face{${src}size-adjust:94.76%;ascent-override:105.53%;descent-override:21.11%;line-gap-override:0%;unicode-range:U+0030-0039;}`,
      `@font-face{${src}size-adjust:122.01%;ascent-override:81.96%;descent-override:16.39%;line-gap-override:0%;unicode-range:U+003A;}`,
    ]);
    loadFonts(MODULE);
    const css = document.getElementById("reolink-viewer-fonts")?.textContent ?? "";
    for (const fallback of FALLBACKS) expect(css).toContain(fallbackFace(fallback));
    // Every weight the panel sets, for each family's stand-ins.
    const weights = (family: string) => FALLBACKS.filter(([f]) => f === family).map(([, w]) => w);
    expect(weights("Barlow Fallback")).toEqual([400, 500, 600]);
    expect(weights("Barlow Semi Condensed Fallback")).toEqual([500, 600]);
    expect(weights("Barlow Fallback Roboto")).toEqual([400, 500, 600]);
    expect(weights("Barlow Semi Condensed Fallback Roboto")).toEqual([500, 600]);
  });

  it("asks for Barlow 400 and 500 and Barlow Semi Condensed 600 at once, once", () => {
    preloadFonts(MODULE);
    preloadFonts(MODULE);
    const links = [...document.head.querySelectorAll<HTMLLinkElement>('link[rel="preload"]')];
    expect(links.map((link) => link.getAttribute("href"))).toEqual(PRELOADED.map((file) => `https://ha.local/reolink_viewer_frontend/fonts/${file}`));
    expect(PRELOADED).toEqual(["barlow-400.woff2", "barlow-500.woff2", "barlow-semi-condensed-600.woff2"]);
    for (const link of links) {
      expect(link.getAttribute("as")).toBe("font");
      expect(link.getAttribute("type")).toBe("font/woff2");
      expect(link.getAttribute("crossorigin")).toBe("anonymous");
    }
  });
});
