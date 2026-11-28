import { test, expect } from '../../src/fixtures/api.fixture';
import { Page, Pokemon, Species, Ability, Type, Move, Berry, Item, Generation, Region } from '../../src/domain/models';
test('PK-09 Evolution chain traversal', async ({ api, catalogue }) => {
    const { evolution: e } = await catalogue.lineage(1);
    expect(e.chain.species.name).toBe('bulbasaur');
    expect(e.chain.evolves_to).toHaveLength(1);
    const i = e.chain.evolves_to[0];
    expect(i.species.name).toBe('ivysaur');
    expect(i.evolves_to).toHaveLength(1);
    expect(i.evolves_to[0].species.name).toBe('venusaur');
    expect(i.evolves_to[0].evolves_to).toEqual([]);
});
