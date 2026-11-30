import { test, expect } from '../../src/fixtures/api.fixture';
import { validatePokemon, ValidationError } from '../../src/domain/validation/pokemon';
const link = (name: string) => ({ name, url: `https://pokeapi.co/api/v2/x/${name}/` });
const validPokemon = { id: 901, name: 'stubmon', height: 7, weight: 69, species: link('stubmon'), types: [{ slot: 1, type: link('grass') }], abilities: [{ ability: link('overgrow') }], stats: [{ base_stat: 45, stat: link('hp') }] };
const errorOf = (fn: () => unknown): ValidationError => {
    try { fn(); }
    catch (e) { if (e instanceof ValidationError) return e; throw e; }
    throw new Error('Expected a ValidationError');
};
test('PK-N12 Runtime resource validation', async ({ stub, makeClient, catalogue, data }) => {
    const { species: _omit, ...missingSpecies } = validPokemon;
    stub.route('/api/v2/pokemon/901/', { json: missingSpecies });
    stub.route('/api/v2/pokemon/902/', { json: { ...validPokemon, id: '902' } });
    stub.route('/api/v2/pokemon/903/', { json: validPokemon });
    const s = await makeClient();

    const noSpecies = errorOf(validatePokemon.bind(null, await s.json('pokemon/901/')));
    expect(noSpecies.issues).toEqual([{ path: 'species', expected: 'object {name, url}', actual: 'missing' }]);
    expect(noSpecies.message).toContain('species expected object {name, url}, got missing');

    const stringId = errorOf(validatePokemon.bind(null, await s.json('pokemon/902/')));
    expect(stringId.issues).toEqual([{ path: 'id', expected: 'positive integer', actual: 'string' }]);

    expect(validatePokemon(await s.json('pokemon/903/')).name).toBe('stubmon');

    // A real response still passes.
    const id = data.knownPokemonId();
    expect(validatePokemon(await catalogue.pokemon(id)).id).toBe(id);
});
