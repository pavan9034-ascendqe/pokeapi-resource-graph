import { test, expect } from '../../src/fixtures/api.fixture';
import { Berry, BerryFirmness } from '../../src/domain/models';
test('PK-N10 Berry firmness backlink', async ({ api }) => {
    const b = await api.json<Berry>('berry/cheri/');
    const f = await api.json<BerryFirmness>(b.firmness.url);
    expect(f.name).toBe(b.firmness.name);
    expect(f.berries.map(x => x.name)).toContain('cheri');
});
