import { test, expect } from '../../src/fixtures/api.fixture';
import { Page, Pokemon, Species, Ability, Type, Move, Berry, Item, Generation, Region } from '../../src/domain/models';
test('PK-07 Ability backlink', async ({ api, catalogue }) => {
    const p = await catalogue.pokemon(1);
    const link = p.abilities.find(x => x.ability.name === 'overgrow');
    expect(link).toBeDefined();
    const a = await api.json<Ability>(link!.ability.url);
    expect(a.name).toBe('overgrow');
    expect(a.pokemon.map(x => x.pokemon.name)).toContain(p.name);
});
