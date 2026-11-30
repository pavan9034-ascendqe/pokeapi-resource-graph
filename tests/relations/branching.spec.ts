import { test, expect } from '../../src/fixtures/api.fixture';

test.describe('Eevee branching evolution', () => {
  test('PK-N07 Eevee branching evolution', async ({ catalogue }) => {
    let directBranchNames: string[] = [];

    await test.step('Follow Eevee through its species to the evolution chain', async () => {
      const { pokemon, species, evolution } = await catalogue.lineage('eevee');

      expect(pokemon.name).toBe('eevee');
      expect(species.name).toBe('eevee');
      expect(evolution.chain.species.name).toBe('eevee');

      directBranchNames = evolution.chain.evolves_to.map(({ species: branchSpecies }) => branchSpecies.name);
    });

    await test.step('Verify Eevee’s direct evolution branches are present and unique', async () => {
      expect(directBranchNames).toEqual(expect.arrayContaining(['vaporeon', 'jolteon', 'flareon']));
      expect(new Set(directBranchNames).size).toBe(directBranchNames.length);
    });
  });
});
