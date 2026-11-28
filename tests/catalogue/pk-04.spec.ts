import { test, expect } from '../../src/fixtures/api.fixture';
import { Page, Pokemon, Species, Ability, Type, Move, Berry, Item, Generation, Region } from '../../src/domain/models';
test('PK-04 Name and numeric identity', async ({ api, catalogue, data }) => {
    const id = data.knownPokemonId();
    const a = await catalogue.pokemon(id);
    expect(a.id).toBe(id);
    expect(a.name).toBeTruthy();
    const b = await catalogue.pokemon(a.name);
    expect(b.id).toBe(a.id);
    expect(b.name).toBe(a.name);
    expect(b.species).toEqual(a.species);
});
