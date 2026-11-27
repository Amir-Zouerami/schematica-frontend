/** Splits a pasted shell command into words, understanding the quoting of bash and Windows. */
export function tokenize(input: string): string[] {
  const text = input
    .replace(/\r\n?/g, '\n')
    .replace(/(\\|\^)[ \t]*\n/g, ' ')
    .trim()
    .replace(/^\$\s+/, '');
  const words: string[] = [];
  let word = '';
  let started = false;
  let index = 0;

  const readQuoted = (quote: string, escapes: boolean) => {
    index += 1;
    for (; index < text.length; index += 1) {
      const char = text.charAt(index);
      if (char === quote) return;
      if (escapes && char === '\\') {
        const [value, length] = readEscape(text, index, quote);
        word += value;
        index += length;
      } else word += char;
    }
    throw new Error('A quote is opened and never closed.');
  };

  for (; index < text.length; index += 1) {
    const char = text.charAt(index);
    if (/\s/.test(char)) {
      if (started) words.push(word);
      word = '';
      started = false;
      continue;
    }
    started = true;
    if (char === '$' && text.charAt(index + 1) === "'") {
      index += 1;
      readQuoted("'", true);
    } else if (char === "'") readQuoted("'", false);
    else if (char === '"') readQuoted('"', true);
    else if (char === '\\') {
      index += 1;
      word += text.charAt(index);
    } else word += char;
  }
  if (started) words.push(word);
  return words;
}

const controlEscapes: Readonly<Record<string, string>> = { n: '\n', t: '\t', r: '\r' };

/** Reads the escape starting at `at`; returns its value and how many extra characters it used. */
function readEscape(text: string, at: number, quote: string): readonly [string, number] {
  const next = text.charAt(at + 1);
  if (quote === '"') {
    if (next === '\n') return ['', 1];
    return '"\\$`'.includes(next) ? [next, 1] : ['\\', 0];
  }
  const unicode = /^u([0-9a-fA-F]{1,4})|^x([0-9a-fA-F]{1,2})/.exec(text.slice(at + 1));
  if (unicode !== null) {
    const hex = unicode[1] ?? unicode[2] ?? '0';
    return [String.fromCharCode(parseInt(hex, 16)), unicode[0].length];
  }
  return [controlEscapes[next] ?? next, 1];
}
