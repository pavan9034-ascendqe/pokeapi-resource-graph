import { test, expect } from '../../src/fixtures/api.fixture';
import { walkPokemonPages } from '../../src/application/pagination';

test.describe('PK-N01 Bounded pagination walker', () => {
    test('returns 15 unique Pokémon names and stops after three pages while next exists', async ({ catalogue }) => {
        await test.step('Walk up to three Pokémon pages of five results starting at offset zero', async () => {
            const pages = await walkPokemonPages(catalogue, 3, 5);
            const names = pages.flatMap(page => page.results.map(result => result.name));

            expect(pages).toHaveLength(3);
            expect(pages.map(page => page.results.length)).toEqual([5, 5, 5]);
            expect(names).toHaveLength(15);
            expect(new Set(names).size).toBe(15);
            expect(pages[2].next).toBeTruthy();
        });
    });
});
