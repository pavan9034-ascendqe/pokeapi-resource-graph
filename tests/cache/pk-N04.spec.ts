import { createServer, type Server } from 'node:http';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { mock } from 'node:test';
import { test as base, expect } from '../../src/fixtures/api.fixture';
import { environment } from '../../config/environment';

const stubPort = 43189;
const stubBaseURL = `http://127.0.0.1:${stubPort}/api/v2/`;

const test = base.extend<{ temporaryCacheDirectory: string }>({
    temporaryCacheDirectory: async ({}, use) => {
        const directory = await mkdtemp(join(tmpdir(), 'pk-n04-cache-'));
        try {
            await use(directory);
        } finally {
            await rm(directory, { recursive: true, force: true });
        }
    },
    apiBaseURL: async ({}, use) => await use(stubBaseURL),
    apiCacheDirectory: async ({ temporaryCacheDirectory }, use) => await use(temporaryCacheDirectory),
});

test.describe('PK-N04 Cache expiry refresh', () => {
    test('refreshes expired Pokémon data from the network and replaces the cache', async ({ catalogue, api, temporaryCacheDirectory }) => {
        let responseName = 'old-stub-data';
        let getCount = 0;
        const server: Server = createServer((request, response) => {
            if (request.method !== 'GET' || request.url !== '/api/v2/pokemon/1/') {
                response.writeHead(404).end();
                return;
            }
            getCount += 1;
            response.writeHead(200, { 'content-type': 'application/json' });
            response.end(JSON.stringify({ id: 1, name: responseName }));
        });

        await new Promise<void>((resolve, reject) => {
            server.once('error', reject);
            server.listen(stubPort, '127.0.0.1', resolve);
        });

        const initialTime = Date.now();
        mock.timers.enable({ apis: ['Date'], now: initialTime });
        try {
            await test.step('Seed the cache with the original stub response', async () => {
                const seeded = await catalogue.pokemon(1);
                expect(seeded.name).toBe('old-stub-data');
                expect(getCount).toBe(1);
                expect(api.evidence.at(-1)?.source).toBe('network');
            });

            await test.step('Advance beyond the cache TTL and fetch changed stub data', async () => {
                responseName = 'refreshed-stub-data';
                mock.timers.tick(environment.ttlMs + 1);

                const refreshed = await catalogue.pokemon(1);
                expect(refreshed.name).toBe('refreshed-stub-data');
                expect(getCount).toBe(2);
                expect(api.evidence.at(-1)?.source).toBe('network');
                expect(api.evidence.at(-1)?.url).toBe(`${stubBaseURL}pokemon/1/`);
            });

            await test.step('Confirm the refreshed response replaced the expired cache entry', async () => {
                const cached = await catalogue.pokemon(1);
                expect(cached.name).toBe('refreshed-stub-data');
                expect(getCount).toBe(2);
                expect(api.evidence.at(-1)?.source).toBe('cache');
                expect(temporaryCacheDirectory).toContain('pk-n04-cache-');
            });
        } finally {
            mock.timers.disable();
            await new Promise<void>((resolve, reject) => {
                server.close((error) => error ? reject(error) : resolve());
            });
        }
    });
});
