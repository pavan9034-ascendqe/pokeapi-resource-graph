import { createServer } from 'node:http';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test as baseTest, expect } from '../../src/fixtures/api.fixture';

let successfulCalls = 0;
let failingCalls = 0;

const test = baseTest.extend({
    apiOverrides: async ({}, use) => {
        const cacheDir = await mkdtemp(join(tmpdir(), 'pk-n06-cache-'));
        successfulCalls = 0;
        failingCalls = 0;
        const server = createServer((request, response) => {
            if (request.url === '/coalesced') {
                successfulCalls += 1;
                setTimeout(() => {
                    response.writeHead(200, { 'content-type': 'application/json' });
                    response.end(JSON.stringify({ result: 'coalesced' }));
                }, 50);
                return;
            }
            if (request.url === '/failing') {
                failingCalls += 1;
                setTimeout(() => {
                    response.writeHead(503, { 'content-type': 'application/json' });
                    response.end(JSON.stringify({ error: 'temporary failure' }));
                }, 50);
                return;
            }
            response.writeHead(404);
            response.end();
        });

        try {
            await new Promise<void>((resolve, reject) => {
                server.once('error', reject);
                server.listen(0, '127.0.0.1', resolve);
            });
            const address = server.address();
            if (!address || typeof address === 'string')
                throw new Error('Local stub server did not bind to a TCP port');
            await use({ baseURL: `http://127.0.0.1:${address.port}/`, cacheDir });
        }
        finally {
            if (server.listening)
                await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
            await rm(cacheDir, { recursive: true, force: true });
        }
    }
});

test.describe('PK-N06 Concurrent request coalescing', () => {

    test('coalesces concurrent reads and retries uncached server failures', async ({ catalogue }) => {
        await test.step('Return the same resource for three simultaneous reads with one HTTP call', async () => {
            const responses = await Promise.all([
                catalogue.api.json<{ result: string }>('coalesced'),
                catalogue.api.json<{ result: string }>('coalesced'),
                catalogue.api.json<{ result: string }>('coalesced')
            ]);

            expect(successfulCalls).toBe(1);
            expect(responses).toEqual([
                { result: 'coalesced' },
                { result: 'coalesced' },
                { result: 'coalesced' }
            ]);
        });

        await test.step('Do not cache a 503 response; a later read reaches the server again', async () => {
            await expect(catalogue.api.json('failing')).rejects.toThrow('GET failing: HTTP 503');
            expect(failingCalls).toBe(1);

            await expect(catalogue.api.json('failing')).rejects.toThrow('GET failing: HTTP 503');
            expect(failingCalls).toBe(2);
        });
    });
});
