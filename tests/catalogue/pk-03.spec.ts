import { test, expect } from '../../src/fixtures/api.fixture';
import { Page, Pokemon, Species, Ability, Type, Move, Berry, Item, Generation, Region } from '../../src/domain/models';
test('PK-03 Previous page round trip', async ({ api, catalogue, data }) => {
    const limit = data.pageLimit();
    const b = await catalogue.page(limit, limit);
    expect(b.previous).toBeTruthy();
    const a = await api.json<Page>(b.previous!);
    expect(a.results).toEqual((await catalogue.page(0, limit)).results);
});
