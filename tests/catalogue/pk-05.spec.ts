import { test, expect } from '../../src/fixtures/api.fixture';
import { Page, Pokemon, Species, Ability, Type, Move, Berry, Item, Generation, Region } from '../../src/domain/models';
test('PK-05 Pokemon measurement and stats', async ({ api, catalogue, data }) => {
    const p = await catalogue.pokemon(data.knownPokemonId());
    expect(p.height).toBeGreaterThan(0);
    expect(p.weight).toBeGreaterThan(0);
    expect(p.stats.map(x => x.stat.name).sort()).toEqual(['hp', 'attack', 'defense', 'special-attack', 'special-defense', 'speed'].sort());
    for (const s of p.stats) {
        expect(Number.isInteger(s.base_stat)).toBe(true);
        expect(s.base_stat).toBeGreaterThan(0);
    }
});
