import { test, expect } from '../../src/fixtures/api.fixture';
import { Page, Pokemon, Species, Ability, Type, Move, Berry, Item, Generation, Region } from '../../src/domain/models';
test('PK-15 Unknown pokemon name', async ({ api, catalogue, data }) => {
    expect((await api.get(`pokemon/${data.unknownPokemonName()}/`)).status).toBe(404);
});
