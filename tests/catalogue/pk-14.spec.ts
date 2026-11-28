import { test, expect } from '../../src/fixtures/api.fixture';
import { Page, Pokemon, Species, Ability, Type, Move, Berry, Item, Generation, Region } from '../../src/domain/models';
test('PK-14 Offset at total count', async ({ api, catalogue, data }) => {
    const limit = data.pageLimit();
    const a = await catalogue.page(0, limit);
    const b = await catalogue.page(a.count, limit);
    expect(b.results).toEqual([]);
    expect(b.next).toBeNull();
});
