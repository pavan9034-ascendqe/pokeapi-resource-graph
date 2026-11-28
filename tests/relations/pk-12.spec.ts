import { test, expect } from '../../src/fixtures/api.fixture';
import { Page, Pokemon, Species, Ability, Type, Move, Berry, Item, Generation, Region } from '../../src/domain/models';
test('PK-12 Generation region round trip', async ({ api, catalogue }) => {
    const g = await api.json<Generation>('generation/1/');
    expect(g.pokemon_species.map(x => x.name)).toContain('bulbasaur');
    const r = await api.json<Region>(g.main_region.url);
    expect(r.name).toBe('kanto');
    expect((await api.json<Generation>(r.main_generation.url)).id).toBe(g.id);
});
