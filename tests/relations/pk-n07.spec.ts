import { test, expect } from '../../src/fixtures/api.fixture';
import { EvolutionNode } from '../../src/domain/models';
test('PK-N07 Eevee branching evolution', async ({ catalogue }) => {
    const { pokemon, species, evolution: e } = await catalogue.lineage('eevee');
    expect(pokemon.name).toBe('eevee');
    expect(species.name).toBe('eevee');
    expect(e.chain.species.name).toBe('eevee');
    const direct = e.chain.evolves_to.map(x => x.species.name);
    expect(direct).toEqual(expect.arrayContaining(['vaporeon', 'jolteon', 'flareon']));
    const all: string[] = [];
    const walk = (n: EvolutionNode) => { all.push(n.species.name); n.evolves_to.forEach(walk); };
    walk(e.chain);
    expect(new Set(all).size).toBe(all.length);
});
