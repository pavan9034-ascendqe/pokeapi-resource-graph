import { test, expect } from '../../src/fixtures/api.fixture';
import { Page, Pokemon, Species, Ability, Type, Move, Berry, Item, Generation, Region } from '../../src/domain/models';
test('PK-13 Listed resource resolves', async ({ api, catalogue, data }) => {
    const p = await catalogue.page(0, data.pageLimit());
    const entry = data.pick(p.results);
    expect((await api.json<Pokemon>(entry.url)).name).toBe(entry.name);
});
