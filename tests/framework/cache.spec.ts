import { createServer } from 'node:http';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { request } from '@playwright/test';
import { test as base, expect, ApiSettings } from '../../src/fixtures/api.fixture';
import { Catalogue } from '../../src/application/catalogue';
import { FileCache } from '../../src/infrastructure/cache/file-cache';
import { ResourceClient } from '../../src/infrastructure/http/resource-client';

type CacheTestFixtures = {
    cacheStub: { baseURL: string; getCount: () => number };
    apiSettings: ApiSettings;
};

const test = base.extend<CacheTestFixtures>({
    cacheStub: async ({}, use) => {
        let getCount = 0;
        const server = createServer((incoming, response) => {
            if (incoming.method === 'GET' && incoming.url === '/api/v2/pokemon/1/') {
                getCount += 1;
                response.writeHead(200, { 'content-type': 'application/json' });
                response.end(JSON.stringify({ id: 1, name: 'bulbasaur' }));
                return;
            }
            response.writeHead(404, { 'content-type': 'application/json' });
            response.end(JSON.stringify({ error: 'Not found' }));
        });
        await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
        const address = server.address();
        if (!address || typeof address === 'string') throw new Error('Local stub server failed to bind');
        await use({ baseURL: `http://127.0.0.1:${address.port}/api/v2/`, getCount: () => getCount });
        await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    },
    apiSettings: async ({ cacheStub }, use) => {
        const cacheDir = await mkdtemp(path.join(tmpdir(), 'pk-n03-cache-'));
        try {
            await use({ baseURL: cacheStub.baseURL, cacheDir });
        } finally {
            await rm(cacheDir, { recursive: true, force: true });
        }
    }
});

test.describe('Cache - persistent cache reuse', () => {
    test('PK-N03 two clients reuse one persistent cache entry', async ({ api, catalogue, apiSettings, cacheStub }) => {
        let firstBody;
        let secondBody;
        let secondContext;

        await test.step('Fetch the Pokémon using the first client', async () => {
            firstBody = await catalogue.pokemon(1);
            expect(firstBody).toEqual({ id: 1, name: 'bulbasaur' });
        });

        await test.step('Fetch the same Pokémon using another client sharing the cache', async () => {
            secondContext = await request.newContext({ timeout: 45000 });
            try {
                const secondClient = new ResourceClient(secondContext, apiSettings.baseURL, new FileCache(apiSettings.cacheDir, 86400000));
                secondBody = await new Catalogue(secondClient).pokemon(1);
                expect(secondBody).toEqual(firstBody);
                expect(secondClient.evidence[0]?.source).toBe('cache');
            } finally {
                await secondContext.dispose();
            }
        });

        await test.step('Verify the stub received only one GET', async () => {
            expect(api.evidence[0]?.source).toBe('network');
            expect(cacheStub.getCount()).toBe(1);
        });
    });
});
