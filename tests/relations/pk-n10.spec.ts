import { test, expect } from '../../src/fixtures/api.fixture';
import { Berry, BerryFirmness } from '../../src/domain/models';

test.describe('PK-N10 Berry firmness backlink', () => {
    test('resolves Cheri berry firmness and includes Cheri in its berries list', async ({ api }) => {
        await test.step('Fetch Cheri berry and follow its firmness link', async () => {
            const berry = await api.json<Berry>('berry/cheri/');
            const firmness = await api.json<BerryFirmness>(berry.firmness.url);

            expect(firmness.name).toBe(berry.firmness.name);
            expect(firmness.berries.map(berryLink => berryLink.name)).toContain('cheri');
        });
    });
});
