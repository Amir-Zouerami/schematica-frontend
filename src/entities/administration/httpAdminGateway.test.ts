import { describe, expect, it, vi } from 'vitest';

import { createHttpAdminGateway } from '@/entities/administration/httpAdminGateway';
import { createFetchHttpClient } from '@/shared/api/fetchHttpClient';

describe('admin gateway', () => {
  it('changes a team only against the version that was edited', async () => {
    const fetchMock = vi.fn<typeof fetch>(() => Promise.resolve(new Response(null)));
    vi.stubGlobal('fetch', fetchMock);
    const gateway = createHttpAdminGateway(
      createFetchHttpClient({ baseUrl: '', getToken: () => null, onUnauthorized: () => {} }),
    );

    await gateway.updateTeam({ id: 't1', etag: 'W/"team-5"' }, { name: 'Design' });

    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe('/api/v3/admin/teams/t1');
    expect(new Headers(init?.headers).get('if-match')).toBe('W/"team-5"');
    vi.unstubAllGlobals();
  });

  it('reads and deletes a backup by encoded id', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            summary: { id: 'b1', createdAt: '2026-12-30T00:00:00Z', sizeBytes: 120 },
            snapshot: { version: 1 },
          }),
          { headers: { 'content-type': 'application/json' } },
        ),
      )
      .mockResolvedValueOnce(new Response(null));
    vi.stubGlobal('fetch', fetchMock);
    const gateway = createHttpAdminGateway(
      createFetchHttpClient({ baseUrl: '', getToken: () => null, onUnauthorized: () => {} }),
    );

    const detail = await gateway.readBackup('b1');
    await gateway.deleteBackup('b1');

    expect(detail.summary.id).toBe('b1');
    expect(fetchMock.mock.calls[0]?.[0]).toBe('/api/v3/admin/state/backups/b1');
    expect(fetchMock.mock.calls[1]?.[0]).toBe('/api/v3/admin/state/backups/b1');
    expect(fetchMock.mock.calls[1]?.[1]?.method).toBe('DELETE');
    vi.unstubAllGlobals();
  });
});
