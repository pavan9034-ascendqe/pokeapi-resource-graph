import { test, expect } from '../../src/fixtures/api.fixture';
import { Page, Pokemon, Species, Ability, Type, Move, Berry, Item, Generation, Region } from '../../src/domain/models';
test('PK-10 Move type resolution', async ({ api, catalogue }) => {
    const m = await api.json<Move>('move/thunderbolt/');
    expect(m.name).toBe('thunderbolt');
    expect(m.power).toBeGreaterThan(0);
    expect((await api.json<Type>(m.type.url)).name).toBe('electric');
});
