import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import {
  ApiContractError,
  ApiError,
  describeError,
  isStaleWrite,
  NetworkError,
} from '@/shared/api/errors';
import { createFetchHttpClient } from '@/shared/api/fetchHttpClient';
import { ifMatch } from '@/shared/api/httpClient';

function jsonResponse(body: unknown, init: ResponseInit = {}): Response {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'content-type': 'application/json' },
    ...init,
  });
}

const fetchMock = vi.fn<typeof fetch>();
let signedOut = 0;

const client = createFetchHttpClient({
  baseUrl: '',
  getToken: () => 'secret-token',
  onUnauthorized: () => {
    signedOut += 1;
  },
});

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  signedOut = 0;
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function requestUrl(input: Parameters<typeof fetch>[0] | undefined): string {
  if (input === undefined) return '';
  if (typeof input === 'string') return input;
  return input instanceof URL ? input.href : input.url;
}

function lastRequest() {
  const [input, init] = fetchMock.mock.calls.at(-1) ?? [];
  return { url: requestUrl(input), init: init ?? {}, headers: new Headers(init?.headers) };
}

describe('send', () => {
  it('sends the bearer token and builds the query string, skipping undefined values', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ ok: true }));

    await client.send('/projects', { query: { page: 2, search: undefined, flag: true } });

    const { url, headers } = lastRequest();
    expect(url).toBe('/api/v3/projects?page=2&flag=true');
    expect(headers.get('authorization')).toBe('Bearer secret-token');
  });

  it('serializes a JSON body and sets the content type', async () => {
    fetchMock.mockResolvedValue(jsonResponse({}));

    await client.send('/projects', { method: 'POST', body: { name: 'A' } });

    const { init, headers } = lastRequest();
    expect(init.body).toBe('{"name":"A"}');
    expect(headers.get('content-type')).toBe('application/json');
  });

  it('turns the server error envelope into an ApiError', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(
        {
          statusCode: 400,
          errorCode: 'VALIDATION_FAILED',
          message: 'Nope',
          requestId: 'r1',
          details: ['name must not be empty'],
        },
        { status: 400, headers: { 'content-type': 'application/json', 'x-request-id': 'r1' } },
      ),
    );

    const error = await client.send('/projects').catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 400, code: 'VALIDATION_FAILED', requestId: 'r1' });
    expect(describeError(error)).toBe('name must not be empty');
  });

  it('says the server cannot be reached when the request gets no answer', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));

    const error = await client.send('/projects').catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(NetworkError);
    expect(describeError(error)).toBe(
      'Cannot reach the Schematica server. Check your connection, then try again.',
    );
  });

  it('lets a request that was cancelled on purpose fail as it was cancelled', async () => {
    const controller = new AbortController();
    controller.abort('left the page');
    fetchMock.mockRejectedValue(controller.signal.reason);

    const error = await client
      .send('/projects', { signal: controller.signal })
      .catch((caught: unknown) => caught);

    expect(error).toBe('left the page');
  });

  it('explains an answer that has no message of its own, such as a proxy page', async () => {
    fetchMock.mockResolvedValue(new Response('<html>Bad gateway</html>', { status: 502 }));

    const error = await client.send('/projects').catch((caught: unknown) => caught);

    expect(describeError(error)).toBe(
      'The Schematica server is not answering (502). Try again in a moment.',
    );
  });

  it('keeps the request id of a server fault, to quote when asking for help', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(
        { message: 'An unexpected internal error occurred.' },
        { status: 500, headers: { 'content-type': 'application/json', 'x-request-id': 'r9' } },
      ),
    );

    const error = await client.send('/projects').catch((caught: unknown) => caught);

    expect(describeError(error)).toBe('An unexpected internal error occurred. (request id r9)');
  });

  it('lists several problems with a separator that keeps them apart', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(
        { message: 'x', details: ['name is required', 'namespaceId must be a valid id'] },
        { status: 400 },
      ),
    );

    const error = await client.send('/projects').catch((caught: unknown) => caught);

    expect(describeError(error)).toBe('name is required; namespaceId must be a valid id');
  });

  it('signs the user out when the server rejects the credentials', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ message: 'Unauthorized' }, { status: 401 }));

    await expect(client.send('/auth/me')).rejects.toBeInstanceOf(ApiError);

    expect(signedOut).toBe(1);
  });

  it('does not sign anyone out for a 401 when no token was sent', async () => {
    const anonymous = createFetchHttpClient({
      baseUrl: '',
      getToken: () => null,
      onUnauthorized: () => {
        signedOut += 1;
      },
    });
    fetchMock.mockResolvedValue(jsonResponse({ message: 'Wrong password' }, { status: 401 }));

    await expect(anonymous.send('/auth/login', { method: 'POST' })).rejects.toBeInstanceOf(
      ApiError,
    );

    expect(signedOut).toBe(0);
  });

  it('ignores a rejection of a token that has since been replaced', async () => {
    let token = 'old-token';
    const switching = createFetchHttpClient({
      baseUrl: '',
      getToken: () => token,
      onUnauthorized: () => {
        signedOut += 1;
      },
    });
    // The person signs in again while a request made with the old session is still on its way.
    fetchMock.mockImplementation(() => {
      token = 'new-token';
      return Promise.resolve(jsonResponse({ message: 'Unauthorized' }, { status: 401 }));
    });

    await expect(switching.send('/auth/me')).rejects.toBeInstanceOf(ApiError);

    expect(signedOut).toBe(0);
  });

  it('lets a request outlive the page when asked to', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));

    await client.send('/locks/1', { method: 'DELETE', keepalive: true });

    expect(lastRequest().init.keepalive).toBe(true);
  });

  it('treats an empty 204 response as no content', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));

    const result = await client.send('/projects/1', { method: 'DELETE' });

    expect(result.data).toBeNull();
  });
});

describe('read', () => {
  it('returns data that matches the schema together with the ETag', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ id: 'a' }, { headers: { 'content-type': 'application/json', etag: 'W/"1"' } }),
    );

    const result = await client.read('/x', z.object({ id: z.string() }));

    expect(result.data).toEqual({ id: 'a' });
    expect(result.headers.etag).toBe('W/"1"');
  });

  it('reports a contract error when the server answers in an unexpected shape', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ id: 42 }));

    await expect(client.read('/x', z.object({ id: z.string() }))).rejects.toBeInstanceOf(
      ApiContractError,
    );
  });
});

describe('ifMatch', () => {
  it('sends the revision the edit is based on as If-Match', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ revision: 3 }));

    await client.send('/projects/1/api-document', {
      method: 'PUT',
      body: { a: 1 },
      headers: ifMatch('W/"api-document-revision-2"'),
    });

    expect(lastRequest().headers.get('if-match')).toBe('W/"api-document-revision-2"');
  });
});

describe('isStaleWrite', () => {
  it('recognises a rejected precondition, by status or by code', () => {
    const base = { requestId: null, details: null };
    expect(isStaleWrite(new ApiError('x', { ...base, status: 412, code: null }))).toBe(true);
    expect(
      isStaleWrite(new ApiError('x', { ...base, status: 400, code: 'PRECONDITION_FAILED' })),
    ).toBe(true);
    expect(isStaleWrite(new ApiError('x', { ...base, status: 500, code: null }))).toBe(false);
    expect(isStaleWrite(new Error('x'))).toBe(false);
  });
});
