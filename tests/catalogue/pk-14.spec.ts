import { test, expect } from '../../src/fixtures/api.fixture';
import { Page, Pokemon, Species, Ability, Type, Move, Berry, Item, Generation, Region } from '../../src/domain/models';
test('PK-14 Offset at total count', async ({ api, catalogue }) => {
    const a = await catalogue.page();
    const b = await catalogue.page(a.count);
    expect(b.results).toEqual([]);
    expect(b.next).toBeNull();
});
