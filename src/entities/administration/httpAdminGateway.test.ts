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
});
