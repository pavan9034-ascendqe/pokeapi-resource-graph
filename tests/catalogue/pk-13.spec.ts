import { test, expect } from '../../src/fixtures/api.fixture';
import { Page, Pokemon, Species, Ability, Type, Move, Berry, Item, Generation, Region } from '../../src/domain/models';
test('PK-13 Listed resource resolves', async ({ api, catalogue }) => {
    const p = await catalogue.page();
    expect((await api.json<Pokemon>(p.results[0].url)).name).toBe(p.results[0].name);
});
