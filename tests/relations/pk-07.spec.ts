import { test, expect } from '../../src/fixtures/api.fixture';
import { Page, Pokemon, Species, Ability, Type, Move, Berry, Item, Generation, Region } from '../../src/domain/models';
test('PK-07 Ability backlink', async ({ api, catalogue, data }) => {
    const p = await catalogue.pokemon(data.knownPokemonId());
    expect(p.abilities.length).toBeGreaterThan(0);
    const link = data.pick(p.abilities);
    const a = await api.json<Ability>(link.ability.url);
    expect(a.name).toBe(link.ability.name);
    expect(a.pokemon.map(x => x.pokemon.name)).toContain(p.name);
});
