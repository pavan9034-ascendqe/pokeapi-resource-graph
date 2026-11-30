import { test, expect } from '../../src/fixtures/api.fixture';
import { Species } from '../../src/domain/models';
test('PK-N08 Localized species names', async ({ api }) => {
    const s = await api.json<Species>('pokemon-species/pikachu/');
    // Language tags are case-insensitive (BCP 47); PokéAPI serves them lowercase, e.g. "ja-hrkt".
    const named = (lang: string) => s.names.filter(n => n.language.name.toLowerCase() === lang.toLowerCase());
    expect(named('en')).toHaveLength(1);
    expect(named('en')[0].name).toBe('Pikachu');
    const ja = named('ja-Hrkt');
    expect(ja).toHaveLength(1);
    expect(ja[0].name.length).toBeGreaterThan(0);
    expect(ja[0].name).toMatch(/[^\x00-\x7F]/);
});
