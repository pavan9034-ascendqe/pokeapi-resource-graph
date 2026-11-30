import { test, expect } from '../../src/fixtures/api.fixture';
test('PK-N03 Persistent cache reuse', async ({ stub, makeClient, data }) => {
    const path = '/api/v2/pokemon/25/';
    stub.route(path, { json: { id: 25, name: data.faker.word.noun().toLowerCase() } });
    const first = await makeClient(), second = await makeClient();  // two clients, one temp cache directory
    const a = await first.get('pokemon/25/');
    const b = await second.get('pokemon/25/');
    expect(b.status).toBe(200);
    expect(b.body).toBe(a.body);
    expect(b.savedAt).toBe(a.savedAt);
    expect(stub.hits(path)).toBe(1);
    expect(first.evidence[0].source).toBe('network');
    expect(second.evidence[0].source).toBe('cache');
    expect(second.networkRequests).toBe(0);
});
