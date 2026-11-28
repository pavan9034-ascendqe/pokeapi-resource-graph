import { test, expect } from '../../src/fixtures/api.fixture';
import { Page, Pokemon, Species, Ability, Type, Move, Berry, Item, Generation, Region } from '../../src/domain/models';
test('PK-11 Berry item resolution', async ({ api, catalogue }) => {
    const b = await api.json<Berry>('berry/cheri/');
    expect(b.name).toBe('cheri');
    expect((await api.json<Item>(b.item.url)).name).toBe('cheri-berry');
});
