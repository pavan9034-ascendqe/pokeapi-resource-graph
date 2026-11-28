import { test, expect } from '../../src/fixtures/api.fixture';
import { Page, Pokemon, Species, Ability, Type, Move, Berry, Item, Generation, Region } from '../../src/domain/models';
test('PK-06 Species default variety backlink', async ({ api, catalogue }) => {
    const p = await catalogue.pokemon(1);
    const s = await api.json<Species>(p.species.url);
    expect(s.name).toBe('bulbasaur');
    const defaults = s.varieties.filter(x => x.is_default);
    expect(defaults).toHaveLength(1);
    expect((await api.json<Pokemon>(defaults[0].pokemon.url)).id).toBe(p.id);
});
