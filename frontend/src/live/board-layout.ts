// How the live board fills itself. Its tiles come in the cameras' shapes (one
// cell, a doorbell two rows tall, a panorama two columns wide), so a plain
// grid often ends in a half-empty row. Here some cameras are given a larger
// tile (2 × 2 cells, or one of 3 × 3) so that the grid comes out full, and of
// the full ones the board takes the one with the largest pictures that leaves
// today's events in sight. Cameras keep their numbers and their order.

/** A camera's shape on the board: a doorbell's, a panorama's, or any other (one cell). */
export type TileShape = "tall" | "wide" | undefined;
/** A tile's size in cells; "big" is 2 × 2, "huge" 3 × 3, "full" a doorbell the width of a phone. */
export type TileSize = "tall" | "wide" | "big" | "huge" | "full" | undefined;

export interface BoardLayout {
  cols: number;
  rows: number;
  /** Each camera's tile, in the board's order. */
  sizes: TileSize[];
  /** Cells left empty. */
  holes: number;
  /** The grid's width, px: less than the board's when the pictures would not fit its height. */
  width: number;
  /** One row's height, px. */
  row: number;
}

export interface BoardSpace {
  /** The board's width and the height its pictures may take, px. */
  width: number;
  height: number;
  gap: number;
}

const CELL = 9 / 16;
const SPAN: Record<NonNullable<TileSize>, readonly [cols: number, rows: number]> = {
  tall: [1, 2],
  wide: [2, 1],
  big: [2, 2],
  huge: [3, 3],
  full: [2, 4],
};
const span = (size: TileSize): readonly [number, number] => (size ? SPAN[size] : [1, 1]);

/** A grid narrower than this is a phone's: it scrolls rather than shrinks. */
const WIDE_PX = 800;
/** A board of this few cameras, a little too tall, is made narrower: down to this share of its width. */
const SHRINK_FEW = 2;
const SHRINK_MIN = 0.7;

/** The most cameras given a larger tile: enough to fill any board's rows. */
const MOST_GROWN = 12;

/** The most columns a board this wide takes. */
export function maxColumns(width: number): number {
  return width >= 1100 ? 5 : width >= 800 ? 4 : width >= 540 ? 3 : 2;
}

/**
 * The rows the tiles take and the cells left empty, placed as the grid's
 * `dense` flow places them: each in the first place it fits, from the top.
 * `jumps` counts the tiles that come before an earlier one in reading order.
 */
export function pack(sizes: readonly TileSize[], cols: number): { rows: number; holes: number; jumps: number } {
  const taken: boolean[][] = [];
  const free = (r: number, c: number, w: number, h: number): boolean => {
    for (let y = r; y < r + h; y += 1) for (let x = c; x < c + w; x += 1) if (taken[y]?.[x]) return false;
    return true;
  };
  let area = 0;
  let jumps = 0;
  let furthest = -1;
  for (const size of sizes) {
    const [w, h] = span(size);
    area += w * h;
    for (let at = 0; ; at += 1) {
      const r = Math.floor(at / cols);
      const c = at % cols;
      if (c + w > cols || !free(r, c, w, h)) continue;
      for (let y = r; y < r + h; y += 1) {
        const line = (taken[y] ??= []);
        for (let x = c; x < c + w; x += 1) line[x] = true;
      }
      if (at < furthest) jumps += 1;
      furthest = Math.max(furthest, at);
      break;
    }
  }
  return { rows: taken.length, holes: taken.length * cols - area, jumps };
}

/**
 * The board's layout. `plays` says which cameras play by themselves: they are
 * given the larger tiles before one that waits for a tap. `ratio` is the
 * picture's shape when there is only one camera.
 */
export function boardLayout(
  shapes: readonly TileShape[],
  space: BoardSpace,
  plays: readonly boolean[] = [],
  ratio = 1 / CELL,
): BoardLayout {
  const { width, height, gap } = space;
  if (shapes.length === 1) {
    // One camera: its whole picture, as large as the board takes.
    const w = width >= WIDE_PX ? Math.min(width, height * ratio) : width;
    return { cols: 1, rows: 1, sizes: [undefined], holes: 0, width: w, row: w / ratio };
  }
  const measure = (cols: number, rows: number, w: number) => {
    const row = ((w - (cols - 1) * gap) / cols) * CELL;
    return { row, tall: rows * row + (rows - 1) * gap };
  };
  // Who may grow: one-cell cameras, those that play by themselves leading. The
  // larger ones are neighbours in this order, from where the numbers read best.
  const singles = shapes.flatMap((shape, i) => (shape ? [] : [i]));
  const players = singles.filter((i) => plays.at(i) !== false);
  const order = [...players, ...singles.filter((i) => plays.at(i) === false)];
  let best: (BoardLayout & Candidate) | undefined;
  // On a phone a doorbell may take the whole width, as a camera beside it would.
  const tries: { cols: number; base: readonly TileSize[] }[] = range(2, maxColumns(width)).map((cols) => ({ cols, base: shapes }));
  if (maxColumns(width) === 2 && shapes.includes("tall")) {
    tries.push({ cols: 2, base: shapes.map((shape) => (shape === "tall" ? "full" : shape)) });
  }
  for (const { cols, base } of tries) {
    const cells = base.reduce((n, size) => n + span(size)[0] * span(size)[1], 0);
    for (const huge of cols > 3 && order.length > 1 ? [0, 1] : [0]) {
      for (let big = 0; big + huge <= Math.min(order.length, MOST_GROWN); big += 1) {
        const grown = huge + big;
        for (let from = 0; from <= (grown ? Math.max(0, players.length - grown) : 0); from += 1) {
          const sizes: TileSize[] = [...base];
          order.slice(from, from + grown).forEach((i, n) => {
            sizes[i] = n < huge ? "huge" : "big";
          });
          const { rows, holes, jumps } = pack(sizes, cols);
          const { row, tall } = measure(cols, rows, width);
          const next = { cols, rows, sizes, holes, jumps, width, row, tall, fits: tall <= height };
          if (!best || better(next, best)) best = next;
          // Its cells cannot fill the rows, whichever cameras grow.
          if ((cells + 8 * huge + 3 * big) % cols) break;
        }
      }
    }
  }
  if (!best) return { cols: 2, rows: 0, sizes: [], holes: 0, width, row: 0 };
  const layout: BoardLayout = { cols: best.cols, rows: best.rows, sizes: best.sizes, holes: best.holes, width, row: best.row };
  // Two cameras a little too tall on a desk: the same board, narrower. (More
  // keep the page's edges, and the last of them may be scrolled to.)
  const share = height / best.tall;
  if (!best.fits && shapes.length <= SHRINK_FEW && width >= WIDE_PX && share >= SHRINK_MIN) {
    layout.width = Math.round(width * share);
    layout.row = measure(layout.cols, layout.rows, layout.width).row;
  }
  return layout;
}

const range = (from: number, to: number): number[] => Array.from({ length: to - from + 1 }, (_, i) => from + i);

interface Candidate {
  holes: number;
  jumps: number;
  fits: boolean;
  tall: number;
}

/**
 * Fewer empty cells first; then one that fits, with the largest pictures; else
 * the shortest; of those alike, the one whose numbers read in order.
 */
function better(a: Candidate, b: Candidate): boolean {
  if (a.holes !== b.holes) return a.holes < b.holes;
  if (a.fits !== b.fits) return a.fits;
  if (Math.abs(a.tall - b.tall) > 1) return a.fits ? a.tall > b.tall : a.tall < b.tall;
  return a.jumps < b.jumps;
}
