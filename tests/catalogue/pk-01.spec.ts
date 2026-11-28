import { test, expect } from '../../src/fixtures/api.fixture';
import { Page, Pokemon, Species, Ability, Type, Move, Berry, Item, Generation, Region } from '../../src/domain/models';
test('PK-01 First page contract', async ({ api, catalogue }) => {
    const p = await catalogue.page();
    expect(p.results).toHaveLength(5);
    expect(new Set(p.results.map(x => x.name)).size).toBe(5);
    expect(p.count).toBeGreaterThanOrEqual(5);
    expect(p.previous).toBeNull();
    expect(p.next).toBeTruthy();
});
