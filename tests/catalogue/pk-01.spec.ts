import { test, expect } from '../../src/fixtures/api.fixture';
import { Page, Pokemon, Species, Ability, Type, Move, Berry, Item, Generation, Region } from '../../src/domain/models';
test('PK-01 First page contract', async ({ api, catalogue, data }) => {
    const limit = data.pageLimit();
    const p = await catalogue.page(0, limit);
    expect(p.results).toHaveLength(limit);
    expect(new Set(p.results.map(x => x.name)).size).toBe(limit);
    expect(p.count).toBeGreaterThanOrEqual(limit);
    expect(p.previous).toBeNull();
    expect(p.next).toBeTruthy();
});
