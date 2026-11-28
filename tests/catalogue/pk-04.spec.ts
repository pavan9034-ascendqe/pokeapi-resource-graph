import { test, expect } from '../../src/fixtures/api.fixture';
import { Page, Pokemon, Species, Ability, Type, Move, Berry, Item, Generation, Region } from '../../src/domain/models';
test('PK-04 Name and numeric identity', async ({ api, catalogue }) => {
    const a = await catalogue.pokemon(1), b = await catalogue.pokemon('bulbasaur');
    expect(a.id).toBe(1);
    expect(a.name).toBe('bulbasaur');
    expect(b.id).toBe(a.id);
    expect(b.name).toBe(a.name);
    expect(b.species).toEqual(a.species);
});
