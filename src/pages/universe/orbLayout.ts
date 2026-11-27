const palette = [
  ['#7a6bff', '#3a2bb8'],
  ['#12c9b8', '#04736a'],
  ['#ff7d9d', '#b81f57'],
  ['#ffb54a', '#cc6200'],
  ['#4fb4ff', '#1d57c4'],
  ['#a5d65a', '#3f7d1d'],
] as const;

const sizes = [300, 250, 320, 220, 270, 240];
const offsets = [-30, 60, -10, 40, -50, 20];

/** Each position in the list gets the same colour, size and drift every time. */
export function orbStyle(index: number) {
  const [from, to] = palette[index % palette.length] ?? palette[0];
  return {
    '--from': from,
    '--to': to,
    '--size': `${sizes[index % sizes.length] ?? 260}px`,
    translate: `0 ${offsets[index % offsets.length] ?? 0}px`,
  };
}
