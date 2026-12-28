const palette = [
  ['#7a6bff', '#3a2bb8'],
  ['#12c9b8', '#04736a'],
  ['#ff7d9d', '#b81f57'],
  ['#ffb54a', '#cc6200'],
  ['#4fb4ff', '#1d57c4'],
  ['#a5d65a', '#3f7d1d'],
] as const;

const sizes = [300, 250, 320, 220, 270, 240];
const drifts = [-30, 60, -10, 40, -50, 20];

/** Room for the largest circle, its ring and its drift, so neighbours never touch. */
const cell = { width: 370, height: 450 };

export interface Orb {
  /** The centre, in canvas coordinates. */
  x: number;
  y: number;
  size: number;
  colours: readonly [string, string];
}

export function universeColumns(count: number, screenWidth: number): number {
  if (screenWidth < 700) return 1;
  return Math.max(1, Math.min(count, Math.max(3, Math.ceil(Math.sqrt(count * 1.6)))));
}

/** Between circles stacked in one column, ring included. */
const stackGap = 40;
/** A phone shows its circles smaller than a desktop does. */
const stackWidth = 340;

const sizeAt = (index: number) => sizes[index % sizes.length] ?? 260;
const coloursAt = (index: number) => palette[index % palette.length] ?? palette[0];

function stacked(count: number) {
  let top = 0;
  const orbs: Orb[] = Array.from({ length: count }, (_, index) => {
    const size = sizeAt(index);
    const y = top + stackGap / 2 + size / 2;
    top += size + stackGap;
    return { x: stackWidth / 2, y, size, colours: coloursAt(index) };
  });
  return { orbs, width: stackWidth, height: Math.max(top, stackGap) };
}

/** Each position in the list gets the same colour, size and drift every time. */
export function layoutUniverse(count: number, columns: number) {
  if (columns === 1) return stacked(count);
  const rows = Math.ceil(count / columns);
  const width = Math.max(1, Math.min(count, columns)) * cell.width;
  const orbs: Orb[] = Array.from({ length: count }, (_, index) => {
    const row = Math.floor(index / columns);
    const inRow = Math.min(columns, count - row * columns);
    const start = (width - inRow * cell.width) / 2;
    return {
      x: start + (index % columns) * cell.width + cell.width / 2,
      y: row * cell.height + cell.height / 2 + (drifts[index % drifts.length] ?? 0),
      size: sizeAt(index),
      colours: coloursAt(index),
    };
  });
  return { orbs, width, height: Math.max(1, rows) * cell.height };
}

/** Room above each namespace's circles for its name, and between one namespace and the next. */
const heading = { height: 110, gap: 40 };

export interface NamespaceHeading {
  /** The centre of the heading, in canvas coordinates. */
  x: number;
  /** Its top edge. */
  y: number;
  /** The width of the circles beneath it. */
  width: number;
}

/**
 * Lays out several groups of circles, one under another, each below a heading. Circles come back
 * group after group, so they line up with the projects in that order.
 */
export function layoutNamespaces(counts: readonly number[], columns: number) {
  const groups = counts.map((count) => layoutUniverse(count, columns));
  const width = Math.max(1, ...groups.map((group) => group.width));
  const orbs: Orb[] = [];
  const headings: NamespaceHeading[] = [];
  let top = 0;
  for (const group of groups) {
    const left = (width - group.width) / 2;
    headings.push({ x: width / 2, y: top, width: group.width });
    const below = top + heading.height;
    for (const orb of group.orbs) orbs.push({ ...orb, x: orb.x + left, y: orb.y + below });
    top = below + group.height + heading.gap;
  }
  return { orbs, headings, width, height: Math.max(1, top - heading.gap) };
}
