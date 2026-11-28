import { test, expect } from '../../src/fixtures/api.fixture';
import { Page, Pokemon, Species, Ability, Type, Move, Berry, Item, Generation, Region } from '../../src/domain/models';
test('PK-08 Type backlink', async ({ api, catalogue }) => {
    const p = await catalogue.pokemon(1);
    const link = p.types.find(x => x.type.name === 'grass');
    expect(link).toBeDefined();
    const t = await api.json<Type>(link!.type.url);
    expect(t.name).toBe('grass');
    expect(t.pokemon.map(x => x.pokemon.name)).toContain(p.name);
});
