import { createServer } from 'node:http';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test as base, expect } from '../../src/fixtures/api.fixture';

const minimalPokemon = () => ({
    id: 1,
    name: 'stub-pokemon',
    abilities: [],
    cries: { latest: null, legacy: null },
    forms: [],
    game_indices: [],
    held_items: [],
    location_area_encounters: '/api/v2/pokemon/1/encounters',
    moves: [],
    past_abilities: [],
    past_stats: [],
    past_types: [],
    species: { name: 'stub-species', url: 'https://pokeapi.co/api/v2/pokemon-species/1/' },
    sprites: {
        back_default: null,
        back_female: null,
        back_shiny: null,
        back_shiny_female: null,
        front_default: null,
        front_female: null,
        front_shiny: null,
        front_shiny_female: null
    },
    stats: [],
    types: []
});

const test = base.extend<{
    apiCacheDir: string;
    apiBaseURL: string | undefined;
    stubBaseURL: string;
}>({
    apiCacheDir: async ({}, use) => {
        const directory = await mkdtemp(join(tmpdir(), 'pk-n12-cache-'));
        try {
            await use(directory);
        } finally {
            await rm(directory, { recursive: true, force: true });
        }
    },
    stubBaseURL: async ({}, use) => {
        const server = createServer((request, response) => {
            response.setHeader('content-type', 'application/json');
            if (request.url === '/api/v2/pokemon/bad-id/') {
                response.end(JSON.stringify({ ...minimalPokemon(), id: 'not-an-integer' }));
                return;
            }
            if (request.url === '/api/v2/pokemon/bad-nested-link/') {
                response.end(JSON.stringify({
                    ...minimalPokemon(),
                    types: [{ slot: 1, type: { name: 'fire' } }]
                }));
                return;
            }
            response.statusCode = 404;
            response.end(JSON.stringify({ detail: 'not found' }));
        });
        await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
        const address = server.address();
        if (!address || typeof address === 'string') throw new Error('Local stub did not bind a TCP port');
        try {
            await use(`http://127.0.0.1:${address.port}/api/v2/`);
        } finally {
            await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
        }
    },
    apiBaseURL: async ({ stubBaseURL }, use, testInfo) => {
        await use(testInfo.title.includes('stub') ? stubBaseURL : undefined);
    }
});

test.describe('PK-N12 Runtime resource validation', () => {
    test('PK-N12 rejects malformed Pokémon responses from a local stub with field-specific diagnostics', async ({ catalogue }) => {
        await test.step('Reject a Pokémon response with an invalid identifier', async () => {
            await expect(catalogue.pokemon('bad-id')).rejects.toThrow('Invalid Pokémon response at id: expected an integer');
        });
        await test.step('Reject a Pokémon response with a malformed nested type link', async () => {
            await expect(catalogue.pokemon('bad-nested-link')).rejects.toThrow('Invalid Pokémon response at types[0].type.url: expected a string');
        });
    });

    test('PK-N12 accepts a valid live Pokémon response', async ({ catalogue, data }) => {
        const pokemonId = data.knownPokemonId();
        const pokemon = await test.step('Retrieve and validate a live Pokémon response', async () => catalogue.pokemon(pokemonId));
        await test.step('Confirm the live response satisfies the Pokémon resource shape', async () => {
            expect(pokemon.id).toBe(pokemonId);
            expect(typeof pokemon.name).toBe('string');
            expect(pokemon.name.length).toBeGreaterThan(0);
            expect(pokemon.species.name.length).toBeGreaterThan(0);
        });
    });
});
