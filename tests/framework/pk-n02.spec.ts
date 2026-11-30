import { test, expect } from '../../src/fixtures/api.fixture';
import { walkPages, PaginationCycleError } from '../../src/application/pagination';
test('PK-N02 Repeated URL cycle guard', async ({ stub, makeClient }) => {
    const p1 = '/api/v2/pokemon/?offset=0&limit=2', p2 = '/api/v2/pokemon/?offset=2&limit=2';
    const link = (name: string) => ({ name, url: `${stub.baseURL}pokemon/${name}/` });
    stub.route(p1, { json: { count: 4, next: stub.origin + p2, previous: null, results: [link('a'), link('b')] } });
    // Page 2 links back to page 1.
    stub.route(p2, { json: { count: 4, next: stub.origin + p1, previous: stub.origin + p1, results: [link('c'), link('d')] } });
    const api = await makeClient();
    const error = await walkPages(api, 'pokemon/?offset=0&limit=2', { maxPages: 10 }).catch(e => e);
    expect(error).toBeInstanceOf(PaginationCycleError);
    expect(error.url).toBe(stub.origin + p1);
    expect(error.pagesFetched).toBe(2);
    expect(error.message).toContain('cycle');
    // No third request: the repeated URL is rejected before it is fetched.
    expect(stub.hits(p1)).toBe(1);
    expect(stub.hits(p2)).toBe(1);
    expect(stub.totalHits).toBe(2);
});
