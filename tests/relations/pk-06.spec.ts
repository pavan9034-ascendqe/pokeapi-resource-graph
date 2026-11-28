import { test, expect } from '../../src/fixtures/api.fixture';
import { Page, Pokemon, Species, Ability, Type, Move, Berry, Item, Generation, Region } from '../../src/domain/models';
test('PK-06 Species default variety backlink', async ({ api, catalogue, data }) => {
    const p = await catalogue.pokemon(data.knownPokemonId());
    const s = await api.json<Species>(p.species.url);
    expect(s.name).toBe(p.species.name);
    const defaults = s.varieties.filter(x => x.is_default);
    expect(defaults).toHaveLength(1);
    expect((await api.json<Pokemon>(defaults[0].pokemon.url)).id).toBe(p.id);
});
