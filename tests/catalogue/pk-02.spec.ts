import { test, expect } from '../../src/fixtures/api.fixture';
import { Page, Pokemon, Species, Ability, Type, Move, Berry, Item, Generation, Region } from '../../src/domain/models';
test('PK-02 Next page traversal', async ({ api, catalogue }) => {
    const a = await catalogue.page();
    expect(a.next).toBeTruthy();
    const b = await api.json<Page>(a.next!);
    expect(b.results).toHaveLength(5);
    expect(b.results.every(x => !a.results.some(y => y.name === x.name))).toBe(true);
});
