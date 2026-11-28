import { test, expect } from '../../src/fixtures/api.fixture';
import { Page, Pokemon, Species, Ability, Type, Move, Berry, Item, Generation, Region } from '../../src/domain/models';
test('PK-02 Next page traversal', async ({ api, catalogue, data }) => {
    const limit = data.pageLimit();
    const a = await catalogue.page(0, limit);
    expect(a.next).toBeTruthy();
    const b = await api.json<Page>(a.next!);
    expect(b.results).toHaveLength(limit);
    expect(b.results.every(x => !a.results.some(y => y.name === x.name))).toBe(true);
});
