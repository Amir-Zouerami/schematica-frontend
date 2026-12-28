import { afterEach, describe, expect, it, vi } from 'vitest';

import { createHttpProjectGateway } from '@/entities/project/httpProjectGateway';
import { createFetchHttpClient } from '@/shared/api/fetchHttpClient';

const project = {
  id: 'p1',
  namespaceId: 'n2',
  name: 'Billing',
  description: null,
  validation: { lintPolicy: 'warn' },
  links: [],
  etag: 'W/"project-2"',
  createdAt: '2026-06-01T00:00:00.000Z',
  updatedAt: '2026-06-02T00:00:00.000Z',
};

describe('project gateway', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('moves a project by sending only its new namespace, against the version that was loaded', async () => {
    const fetchMock = vi.fn<typeof fetch>(() =>
      Promise.resolve(
        new Response(JSON.stringify(project), {
          headers: { 'content-type': 'application/json' },
        }),
      ),
    );
    vi.stubGlobal('fetch', fetchMock);
    const gateway = createHttpProjectGateway(
      createFetchHttpClient({ baseUrl: '', getToken: () => null, onUnauthorized: () => {} }),
    );

    const moved = await gateway.move('p1', 'W/"project-1"', 'n2');

    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe('/api/v3/projects/p1');
    expect(init?.method).toBe('PATCH');
    expect(new Headers(init?.headers).get('if-match')).toBe('W/"project-1"');
    expect(init?.body).toBe('{"namespaceId":"n2"}');
    expect(moved.namespaceId).toBe('n2');
  });
});
