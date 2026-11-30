import { createServer, Server } from 'node:http';
import { AddressInfo } from 'node:net';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test as apiTest, expect } from '../../src/fixtures/api.fixture';
import type { ApiConfig } from '../../src/fixtures/api.fixture';

type LocalStub = { baseURL: string; cacheDir: string; requestCount: () => number };
const test = apiTest.extend<{ localStub: LocalStub; apiConfig: ApiConfig }>({
    localStub: async ({}, use) => {
        let server: Server | undefined;
        let requestCount = 0;
        const cacheDir = await mkdtemp(join(tmpdir(), 'pk-n11-cache-'));
        try {
            server = createServer((_request, response) => {
                requestCount += 1;
                response.writeHead(200, { 'content-type': 'application/json' });
                response.end('{}');
            });
            await new Promise<void>((resolve, reject) => {
                server!.once('error', reject);
                server!.listen(0, '127.0.0.1', resolve);
            });
            const address = server.address() as AddressInfo;
            await use({ baseURL: `http://127.0.0.1:${address.port}/api/v2/`, cacheDir, requestCount: () => requestCount });
        }
        finally {
            if (server?.listening)
                await new Promise<void>((resolve, reject) => server!.close(error => error ? reject(error) : resolve()));
            await rm(cacheDir, { recursive: true, force: true });
        }
    },
    apiConfig: async ({ localStub }, use) => { await use(localStub); }
});

test.describe('PK-N11 Foreign URL rejection', () => {
    test('rejects foreign-origin and out-of-prefix URLs before network access', async ({ catalogue, localStub }) => {
        await test.step('Reject a foreign-origin URL before network access', async () => {
            await expect(catalogue.api.get('https://example.invalid/api/v2/pokemon/')).rejects.toThrow('Resource URL outside configured API');
            expect(localStub.requestCount()).toBe(0);
        });

        await test.step('Reject a same-origin path outside the API prefix before network access', async () => {
            await expect(catalogue.api.get('/outside/pokemon/')).rejects.toThrow('Resource URL outside configured API');
            expect(localStub.requestCount()).toBe(0);
        });
    });
});
