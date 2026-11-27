import type { CurlPair } from '@/shared/lib/curl/parseCurl';
import type { JsonValue } from '@/shared/types/json';

export interface OutgoingRequest {
  method: string;
  server: string;
  /** With path parameters already filled in. */
  path: string;
  query: CurlPair[];
  headers: CurlPair[];
  contentType: string | null;
  body: JsonValue;
}

const asText = (value: JsonValue) => (typeof value === 'string' ? value : JSON.stringify(value));

const quote = (text: string) => `'${text.replaceAll("'", `'\\''`)}'`;

export function requestUrl({ server, path, query }: OutgoingRequest): string {
  const base = `${server.replace(/\/$/, '')}${encodeURI(path)}`;
  if (query.length === 0) return base;
  const search = query
    .map(({ name, value }) => `${encodeURIComponent(name)}=${encodeURIComponent(value)}`)
    .join('&');
  return `${base}?${search}`;
}

export function bodyText(body: JsonValue, contentType: string | null): string {
  if (typeof body === 'string') return body;
  if (contentType?.includes('x-www-form-urlencoded') && body !== null && !Array.isArray(body)) {
    if (typeof body === 'object') {
      return new URLSearchParams(
        Object.entries(body).map(([name, value]) => [name, asText(value)]),
      ).toString();
    }
  }
  return JSON.stringify(body, null, 2);
}

export function buildCurl(request: OutgoingRequest): string {
  const { method, contentType, body } = request;
  const lines = [`curl -X ${method} ${quote(requestUrl(request))}`];
  for (const { name, value } of request.headers) lines.push(`-H ${quote(`${name}: ${value}`)}`);
  if (body !== null && contentType !== null) {
    if (contentType === 'multipart/form-data' && typeof body === 'object' && !Array.isArray(body)) {
      // curl writes the multipart content type itself, with the boundary.
      for (const [name, value] of Object.entries(body)) {
        lines.push(`-F ${quote(`${name}=${asText(value)}`)}`);
      }
    } else {
      const charset = contentType.includes('json') ? '; charset=utf-8' : '';
      lines.push(`-H ${quote(`Content-Type: ${contentType}${charset}`)}`);
      lines.push(`--data-raw ${quote(bodyText(body, contentType))}`);
    }
  }
  return lines.join(' \\\n  ');
}
