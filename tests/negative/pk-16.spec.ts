import { test, expect } from '../../src/fixtures/api.fixture';
import { Page, Pokemon, Species, Ability, Type, Move, Berry, Item, Generation, Region } from '../../src/domain/models';
test('PK-16 Unknown pokemon numeric ID', async ({ api, catalogue }) => {
    expect((await api.get('pokemon/99999999/')).status).toBe(404);
});
