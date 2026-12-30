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

  it('loads every project across multiple pages with listAll', async () => {
    const second = { ...project, id: 'p2', name: 'Invoices' };
    const fetchMock = vi.fn<typeof fetch>((input) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      const page = url.includes('page=2') ? 2 : 1;
      return Promise.resolve(
        new Response(
          JSON.stringify({
            items: [page === 1 ? project : second],
            meta: { page, pageSize: 100, totalItems: 2, totalPages: 2 },
          }),
          { headers: { 'content-type': 'application/json' } },
        ),
      );
    });
    vi.stubGlobal('fetch', fetchMock);
    const gateway = createHttpProjectGateway(
      createFetchHttpClient({ baseUrl: '', getToken: () => null, onUnauthorized: () => {} }),
    );

    const all = await gateway.listAll('all');

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(all.map((item) => item.id)).toEqual(['p1', 'p2']);
    const [firstUrl] = fetchMock.mock.calls[0] ?? [];
    expect(firstUrl).toBe('/api/v3/projects?page=1&pageSize=100&scope=all');
  });
});
