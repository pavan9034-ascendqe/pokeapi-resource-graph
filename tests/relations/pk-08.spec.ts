import { test, expect } from '../../src/fixtures/api.fixture';
import { Page, Pokemon, Species, Ability, Type, Move, Berry, Item, Generation, Region } from '../../src/domain/models';
test('PK-08 Type backlink', async ({ api, catalogue, data }) => {
    const p = await catalogue.pokemon(data.knownPokemonId());
    expect(p.types.length).toBeGreaterThan(0);
    const link = data.pick(p.types);
    const t = await api.json<Type>(link.type.url);
    expect(t.name).toBe(link.type.name);
    expect(t.pokemon.map(x => x.pokemon.name)).toContain(p.name);
});
