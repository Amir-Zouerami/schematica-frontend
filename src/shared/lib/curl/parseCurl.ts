import type { JsonValue } from '@/shared/types/json';

import { tokenize } from '@/shared/lib/curl/tokenize';
import { isJsonValue } from '@/shared/types/json';

export interface CurlPair {
  name: string;
  value: string;
}

export interface CurlRequest {
  method: string;
  server: string;
  path: string;
  query: CurlPair[];
  headers: CurlPair[];
  secured: boolean;
  contentType: string | null;
  /** Parsed JSON or form fields when possible, otherwise the text as written. */
  body: JsonValue;
}

/** Headers a browser or curl adds on its own; they say nothing about the API. */
const noiseHeaders = new Set([
  'user-agent',
  'accept',
  'accept-encoding',
  'accept-language',
  'host',
  'content-length',
  'cookie',
  'connection',
  'referer',
  'origin',
]);

const dataFlags = new Set(['-d', '--data', '--data-raw', '--data-binary', '--data-ascii']);
const ignoredFlagsWithValue = new Set([
  '-o',
  '--output',
  '-m',
  '--max-time',
  '--connect-timeout',
  '-A',
  '--user-agent',
  '-e',
  '--referer',
  '-b',
  '--cookie',
  '--proxy',
  '--cacert',
  '--cert',
  '--key',
]);

interface Collected {
  method: string | null;
  url: string | null;
  headers: CurlPair[];
  data: string[];
  form: CurlPair[];
  asQuery: boolean;
  basicAuth: boolean;
  json: boolean;
}

function pair(text: string, separator: string): CurlPair {
  const at = text.indexOf(separator);
  return at < 0
    ? { name: text.trim(), value: '' }
    : { name: text.slice(0, at).trim(), value: text.slice(at + 1).trim() };
}

function encodedData(value: string): string {
  const at = value.indexOf('=');
  return at < 0
    ? encodeURIComponent(value)
    : `${value.slice(0, at)}=${encodeURIComponent(value.slice(at + 1))}`;
}

function collect(words: readonly string[]): Collected {
  const found: Collected = {
    method: null,
    url: null,
    headers: [],
    data: [],
    form: [],
    asQuery: false,
    basicAuth: false,
    json: false,
  };
  let index = 0;
  for (; index < words.length; index += 1) {
    let flag = words[index] ?? '';
    let attached: string | null = null;
    // Both `--header=x` and `-XPOST` carry the value inside the same word.
    const long = /^(--[a-z-]+)=([\s\S]*)$/.exec(flag);
    const short = /^(-[XHdFu])([\s\S]+)$/.exec(flag);
    const match = long ?? short;
    if (match !== null) {
      flag = match[1] ?? flag;
      attached = match[2] ?? '';
    }
    const value = () => {
      if (attached !== null) return attached;
      index += 1;
      const next = words[index];
      if (next === undefined) throw new Error(`${flag} needs a value.`);
      return next;
    };

    if (flag === '-X' || flag === '--request') found.method = value().toUpperCase();
    else if (flag === '-H' || flag === '--header') found.headers.push(pair(value(), ':'));
    else if (dataFlags.has(flag)) found.data.push(value());
    else if (flag === '--data-urlencode') found.data.push(encodedData(value()));
    else if (flag === '--json') {
      found.data.push(value());
      found.json = true;
    } else if (flag === '-F' || flag === '--form') found.form.push(pair(value(), '='));
    else if (flag === '-u' || flag === '--user') {
      value();
      found.basicAuth = true;
    } else if (flag === '-G' || flag === '--get') found.asQuery = true;
    else if (flag === '-I' || flag === '--head') found.method = 'HEAD';
    else if (flag === '--url') found.url = value();
    else if (ignoredFlagsWithValue.has(flag)) value();
    else if (!flag.startsWith('-')) found.url ??= flag;
  }
  return found;
}

function parseUrl(url: string): URL {
  try {
    return new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(url) ? url : `https://${url}`);
  } catch {
    throw new Error(`"${url}" is not a valid URL.`);
  }
}

function safeDecode(text: string): string {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
}

function parseBody(text: string, contentType: string): JsonValue {
  if (contentType.includes('x-www-form-urlencoded')) {
    return Object.fromEntries(new URLSearchParams(text));
  }
  try {
    const parsed: unknown = JSON.parse(text);
    return isJsonValue(parsed) ? parsed : text;
  } catch {
    return text;
  }
}

/** Reads a cURL command copied from a terminal, a browser or documentation. */
export function parseCurl(input: string): CurlRequest {
  const words = tokenize(input);
  if (words[0]?.replace(/\.exe$/, '') !== 'curl') {
    throw new Error('A cURL command starts with "curl".');
  }
  const found = collect(words.slice(1));
  if (found.url === null) throw new Error('The command has no URL.');
  const url = parseUrl(found.url);
  const query: CurlPair[] = [...url.searchParams].map(([name, value]) => ({ name, value }));
  if (found.asQuery) {
    for (const [name, value] of new URLSearchParams(found.data.join('&'))) {
      query.push({ name, value });
    }
  }

  let secured = found.basicAuth;
  let contentType: string | null = null;
  const headers: CurlPair[] = [];
  for (const header of found.headers) {
    const name = header.name.toLowerCase();
    if (name === 'content-type') contentType = header.value.split(';')[0]?.trim() ?? null;
    else if (name === 'authorization') secured = true;
    else if (!noiseHeaders.has(name) && !name.startsWith('sec-')) headers.push(header);
  }

  let body: JsonValue = null;
  if (found.form.length > 0) {
    contentType = 'multipart/form-data';
    body = Object.fromEntries(found.form.map(({ name, value }) => [name, value]));
  } else if (found.data.length > 0 && !found.asQuery) {
    const text = found.data.join('&');
    const looksJson = found.json || /^\s*[[{]/.test(text);
    contentType ??= looksJson ? 'application/json' : 'application/x-www-form-urlencoded';
    body = parseBody(text, contentType);
  }

  const implied = found.asQuery || body === null ? 'GET' : 'POST';
  return {
    method: found.method ?? implied,
    server: url.origin,
    path: safeDecode(url.pathname),
    query,
    headers,
    secured,
    contentType,
    body,
  };
}
