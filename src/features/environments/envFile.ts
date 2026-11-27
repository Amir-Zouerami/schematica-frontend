export interface EnvEntry {
  key: string;
  value: string;
}

/** Reads `.env` text: `KEY=value` lines, optionally exported or quoted. `#` lines are ignored. */
export function parseEnvFile(text: string): EnvEntry[] {
  const entries = new Map<string, string>();
  for (const line of text.split(/\r?\n/)) {
    const match = /^\s*(?:export\s+)?([^=#\s][^=]*?)\s*=\s*(.*?)\s*$/.exec(line);
    const key = match?.[1];
    if (key === undefined) continue;
    const raw = match?.[2] ?? '';
    const quoted = /^(["'])([\s\S]*)\1$/.exec(raw);
    // The last assignment of a key wins, as it would in a shell.
    entries.set(key, quoted?.[2] ?? raw);
  }
  return [...entries].map(([key, value]) => ({ key, value }));
}
