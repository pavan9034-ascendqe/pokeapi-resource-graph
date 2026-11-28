import { test, expect } from '../../src/fixtures/api.fixture';
import { Page, Pokemon, Species, Ability, Type, Move, Berry, Item, Generation, Region } from '../../src/domain/models';
test('PK-15 Unknown pokemon name', async ({ api, catalogue }) => {
    expect((await api.get('pokemon/mysdet-does-not-exist-2026/')).status).toBe(404);
});
