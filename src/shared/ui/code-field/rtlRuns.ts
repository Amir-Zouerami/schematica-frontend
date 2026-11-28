/** A letter or digit of a right-to-left script, with the punctuation that belongs to it. */
const strong = '[\\u0590-\\u08FF\\uFB1D-\\uFDFF\\uFE70-\\uFEFF]';
/** What may stand between two words of one run: spaces and the half-space joiners. */
const between = `(?:${strong}| |\\u200C|\\u200D)`;
const run = new RegExp(`${strong}(?:${between}*${strong})?`, 'gu');

export interface Run {
  from: number;
  to: number;
}

/**
 * The stretches of a line written right to left. In code each is isolated, so that quotes, colons
 * and slashes around it stay where the left-to-right line puts them.
 */
export function rtlRuns(line: string): Run[] {
  return [...line.matchAll(run)].map((match) => ({
    from: match.index,
    to: match.index + match[0].length,
  }));
}
