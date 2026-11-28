import { test, expect } from '../../src/fixtures/api.fixture';
import { Page, Pokemon, Species, Ability, Type, Move, Berry, Item, Generation, Region } from '../../src/domain/models';
test('PK-16 Unknown pokemon numeric ID', async ({ api, catalogue, data }) => {
    expect((await api.get(`pokemon/${data.unknownPokemonId()}/`)).status).toBe(404);
});
