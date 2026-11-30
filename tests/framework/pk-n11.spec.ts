import { test, expect } from '../../src/fixtures/api.fixture';
import { walkPages } from '../../src/application/pagination';
test('PK-N11 Foreign URL rejection test', async ({ stub, makeClient }) => {
    stub.route('/api/v2/pokemon/1/', { json: { id: 1 } });
    stub.route('/other/pokemon/1/', { json: { id: 1 } });
    const api = await makeClient();
    const port = new URL(stub.origin).port;
    const rejected = [
        'https://example.com/api/v2/pokemon/1/',          // foreign origin
        `http://localhost:${port}/api/v2/pokemon/1/`,    // same server, different origin
        `${stub.origin}/other/pokemon/1/`,                // same origin, outside /api/v2/
        `${stub.origin}/api/v2-evil/pokemon/1/`,          // prefix look-alike
        '../../other/pokemon/1/',                          // relative traversal out of the base path
    ];
    for (const url of rejected)
        await expect(api.get(url), url).rejects.toThrow('Resource URL outside configured API');
    expect(stub.totalHits).toBe(0);
    expect(api.networkRequests).toBe(0);
    expect(api.evidence).toEqual([]);

    // Traversal: a foreign next link is rejected after the first (allowed) page.
    stub.route('/api/v2/pokemon/?offset=0&limit=1', { json: { count: 2, next: 'https://example.com/api/v2/pokemon/?offset=1&limit=1', previous: null, results: [{ name: 'a', url: 'x' }] } });
    await expect(walkPages(api, 'pokemon/?offset=0&limit=1', { maxPages: 5 })).rejects.toThrow('Resource URL outside configured API');
    expect(stub.totalHits).toBe(1);
});
