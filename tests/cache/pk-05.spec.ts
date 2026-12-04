import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { mkdtemp, mkdir, readFile, rm, writeFile, chmod } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test as base, expect } from '../../src/fixtures/api.fixture';

const pokemonPath = '/api/v2/pokemon/1/';
const pokemonResponse = { id: 1, name: 'stub-pokemon' };
let stubRequests = 0;

async function startStubServer() {
    stubRequests = 0;
    const server = createServer((request, response) => {
        if (request.url !== pokemonPath) {
            response.writeHead(404).end();
            return;
        }
        stubRequests += 1;
        response.writeHead(200, { 'content-type': 'application/json' });
        response.end(JSON.stringify(pokemonResponse));
    });
    await new Promise<void>((resolve, reject) => {
        server.once('error', reject);
        server.listen(0, '127.0.0.1', resolve);
    });
    const address = server.address();
    if (!address || typeof address === 'string')
        throw new Error('Local stub server did not bind to a TCP port');
    return {
        baseURL: `http://127.0.0.1:${address.port}/api/v2/`,
        close: () => new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()))
    };
}

async function cachePath(cacheDir: string, url: string) {
    return join(cacheDir, `${createHash('sha256').update(url).digest('hex')}.json`);
}

const test = base.extend<{ apiBaseURL: string; apiCacheDir: string }>({
    apiBaseURL: async ({}, use) => {
        const stub = await startStubServer();
        try {
            await use(stub.baseURL);
        }
        finally {
            await stub.close();
        }
    },
    apiCacheDir: async ({}, use) => {
        const cacheDir = await mkdtemp(join(tmpdir(), 'pk-n05-cache-'));
        try {
            await use(cacheDir);
        }
        finally {
            await rm(cacheDir, { recursive: true, force: true });
        }
    }
});

test.describe('PK-N05 Corrupt cache recovery', () => {
    test('refetches once and replaces malformed cached JSON', async ({ api, catalogue, apiBaseURL, apiCacheDir }) => {
        const url = new URL(pokemonPath, apiBaseURL).href;
        const file = await cachePath(apiCacheDir, url);
        await mkdir(apiCacheDir, { recursive: true });
        await writeFile(file, '{ malformed json');

        let pokemon: Awaited<ReturnType<typeof catalogue.pokemon>>;
        await test.step('Request the resource with a malformed cache entry', async () => {
            pokemon = await catalogue.pokemon(1);
            expect(pokemon.name).toBe(pokemonResponse.name);
            expect(api.evidence).toHaveLength(1);
            expect(api.evidence[0].source).toBe('network');
            expect(api.evidence[0].url).toBe(url);
            expect(stubRequests).toBe(1);
        });

        await test.step('Confirm the corrupt entry was replaced and the response was fetched only once', async () => {
            const cached = JSON.parse(await readFile(file, 'utf8'));
            expect(cached.body).toBe(JSON.stringify(pokemonResponse));
            expect(cached.status).toBe(200);
            expect(api.evidence).toHaveLength(1);
            expect(pokemon).toMatchObject(pokemonResponse);
        });
    });

    test('raises an explicit permission error for an unreadable cache file', async ({ api, catalogue, apiBaseURL, apiCacheDir }) => {
        const url = new URL(pokemonPath, apiBaseURL).href;
        const file = await cachePath(apiCacheDir, url);
        await mkdir(apiCacheDir, { recursive: true });
        await writeFile(file, JSON.stringify({ savedAt: Date.now(), status: 200, headers: { 'content-type': 'application/json' }, body: JSON.stringify(pokemonResponse) }));
        await chmod(file, 0o000);

        await test.step('Request the resource with a cache file that cannot be read', async () => {
            await expect(catalogue.pokemon(1)).rejects.toMatchObject({ code: 'EACCES' });
            expect(api.evidence).toHaveLength(0);
        });
    });
});
