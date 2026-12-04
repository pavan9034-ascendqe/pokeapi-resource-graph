import { test, expect } from '../../src/fixtures/api.fixture';
import { Species } from '../../src/domain/models';

test.describe('PK-N08 Localized species names', () => {
    test('Pikachu has English and Japanese localized species names', async ({ api, catalogue }) => {
        const species = await test.step('Fetch Pikachu species resource', async () => {
            const pikachu = await catalogue.pokemon('pikachu');
            return api.json<Species>(pikachu.species.url);
        });

        await test.step('Verify the English localized name', async () => {
            const englishName = species.names.find(entry => entry.language.name === 'en')?.name;
            expect(englishName).toBe('Pikachu');
        });

        await test.step('Verify the Japanese localized name contains non-ASCII text', async () => {
            const japaneseName = species.names.find(entry => entry.language.name === 'ja')?.name;
            expect(japaneseName).toBeDefined();
            expect(japaneseName).not.toBe('');
            expect(japaneseName).toMatch(/[^\u0000-\u007F]/);
        });
    });
});
