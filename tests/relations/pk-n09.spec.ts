import { test, expect } from '../../src/fixtures/api.fixture';
import { Move } from '../../src/domain/models';
test('PK-N09 Nullable move power', async ({ api }) => {
    const m = await api.json<Move>('move/splash/');
    expect(m.name).toBe('splash');
    expect(m).toHaveProperty('power');
    expect(m.power).toBeNull();          // strict: 0 or "" would fail
    expect(m.damage_class.name).toBe('status');
});
