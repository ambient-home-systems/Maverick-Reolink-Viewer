import { describe, expect, it } from "vitest";

import { boardLayout, maxColumns, pack, type TileShape, type TileSize } from "./board-layout";

const DESK = { width: 1392, height: 664, gap: 8 };
const PHONE = { width: 366, height: 608, gap: 8 };
const some = (n: number, ...shapes: TileShape[]): TileShape[] => [...shapes, ...Array<TileShape>(n).fill(undefined)];
const tallness = (l: { rows: number; row: number }) => l.rows * l.row + (l.rows - 1) * 8;

describe("pack", () => {
  it("places tiles as the grid's dense flow does, and counts what is left empty", () => {
    expect(pack(some(5), 5)).toEqual({ rows: 1, holes: 0, jumps: 0 });
    expect(pack(some(6), 5)).toEqual({ rows: 2, holes: 4, jumps: 0 });
    // A doorbell, then a panorama: later single tiles go back into the gaps.
    expect(pack(["tall", undefined, "wide", undefined] as TileSize[], 3)).toEqual({ rows: 2, holes: 0, jumps: 1 });
    expect(pack(["big", undefined, undefined], 3)).toEqual({ rows: 2, holes: 0, jumps: 0 });
  });
});

describe("boardLayout", () => {
  it("leaves no empty cell on a desk, for one to sixteen cameras", () => {
    for (let n = 1; n <= 16; n += 1) expect({ n, holes: boardLayout(some(n), DESK).holes }).toEqual({ n, holes: 0 });
    // A doorbell and a panorama among them, as the owner's: 8 and 9 cameras.
    for (const n of [6, 7]) expect(boardLayout(some(n, "tall", "wide"), DESK).holes).toBe(0);
    // A doorbell and one camera: the camera is the large one.
    expect(boardLayout(some(1, "tall"), DESK)).toMatchObject({ cols: 3, sizes: ["tall", "big"], holes: 0 });
  });

  it("leaves no empty cell on a phone either, where the shapes allow it", () => {
    for (let n = 1; n <= 16; n += 1) expect({ n, holes: boardLayout(some(n), PHONE).holes }).toEqual({ n, holes: 0 });
    expect(boardLayout(some(7, "tall", "wide"), PHONE).holes).toBe(0);
    // A doorbell and one camera: each the phone's width.
    expect(boardLayout(some(1, "tall"), PHONE)).toMatchObject({ sizes: ["full", "big"], holes: 0 });
    // Two cameras: one over the other at full width, not two small ones.
    expect(boardLayout(some(2), PHONE).sizes).toEqual(["big", "big"]);
  });

  it("takes the largest pictures that leave today's events in sight", () => {
    for (let n = 1; n <= 12; n += 1) expect(tallness(boardLayout(some(n), DESK))).toBeLessThanOrEqual(DESK.height + 1);
    // Four cameras: a large one with three beside it, not a strip of four.
    expect(boardLayout(some(4), DESK).sizes).toEqual(["huge", undefined, undefined, undefined]);
    expect(boardLayout(some(3), DESK).sizes).toEqual(["big", undefined, undefined]);
  });

  it("keeps the numbers in reading order where it can", () => {
    // A doorbell with two cameras beside it, then the large one; not the large one between them.
    const { sizes, cols } = boardLayout(some(7, "tall"), PHONE);
    expect(pack(sizes, cols)).toMatchObject({ holes: 0, jumps: 0 });
    expect(boardLayout(some(40), DESK).sizes).toHaveLength(40);
  });

  it("shows one camera whole, in its own shape, as large as fits", () => {
    const door = boardLayout(["tall"], DESK, [], 1);
    expect(door).toMatchObject({ cols: 1, sizes: [undefined], width: DESK.height, row: DESK.height });
    const yard = boardLayout([undefined], DESK);
    expect(yard.width).toBeCloseTo(DESK.height * (16 / 9));
    expect(boardLayout([undefined], PHONE).width).toBe(PHONE.width);
  });

  it("gives the larger tiles to cameras that play by themselves", () => {
    // The first waits for a tap (asleep, or watched for its picture).
    expect(boardLayout(some(3), DESK, [false, true, true]).sizes).toEqual([undefined, "big", undefined]);
  });

  it("makes a board narrower only for two cameras on a desk, and never by much", () => {
    const desk = boardLayout(["tall", "tall"], DESK);
    expect(desk.holes).toBe(0);
    expect(desk.width).toBeLessThan(DESK.width);
    expect(tallness(desk)).toBeLessThanOrEqual(DESK.height + 8);
    expect(boardLayout(some(16), PHONE).width).toBe(PHONE.width);
    // Nine cameras in a short window: the page's width, whatever their height.
    expect(boardLayout(some(7, "tall", "wide"), { width: 1232, height: 484, gap: 8 })).toMatchObject({ width: 1232, holes: 0 });
  });

  it("has two to five columns", () => {
    expect([366, 600, 900, 1392, 2500].map(maxColumns)).toEqual([2, 3, 4, 5, 5]);
  });
});
