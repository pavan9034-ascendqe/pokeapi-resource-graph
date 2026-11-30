import { test as base, expect, request, APIRequestContext } from '@playwright/test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { environment as env } from '../../config/environment';
import { ResourceClient } from '../infrastructure/http/resource-client';
import { FileCache, Clock } from '../infrastructure/cache/file-cache';
import { Catalogue } from '../application/catalogue';
import { StubServer } from '../testing/stub-server';
import { TestData } from './test-data';
export interface ClientOptions {
    baseURL?: string;
    cacheDir?: string;
    ttlMs?: number;
    now?: Clock;
}
export const test = base.extend<{
    api: ResourceClient;
    catalogue: Catalogue;
    data: TestData;
    /** Local stub server (framework tests only; no live traffic). */
    stub: StubServer;
    /** Empty temporary cache directory, removed after the test. */
    cacheDir: string;
    /** Creates extra clients; defaults: stub base URL, the temp cacheDir, the configured TTL and the real clock. */
    makeClient: (options?: ClientOptions) => Promise<ResourceClient>;
}>({
    api: async ({}, use, info) => { const context = await request.newContext({ timeout: 45000, proxy: env.proxy ? { server: env.proxy } : undefined }); const api = new ResourceClient(context, env.baseURL, new FileCache(env.cacheDir, env.ttlMs)); try {
        await use(api);
    }
    finally {
        await info.attach('resource-requests', { body: JSON.stringify(api.evidence, null, 2), contentType: 'application/json' });
        await context.dispose();
    } },
    catalogue: async ({ api }, use) => { await use(new Catalogue(api)); },
    data: async ({}, use, info) => {
        const data = TestData.fromEnv();
        info.annotations.push({ type: 'faker-seed', description: String(data.seed) });
        await use(data);
        await info.attach('test-data', { body: JSON.stringify({ fakerSeed: data.seed, replay: `FAKER_SEED=${data.seed} npx playwright test -g "${info.title.split(' ')[0]}"` }, null, 2), contentType: 'application/json' });
    },
    stub: async ({}, use) => {
        const stub = await StubServer.start();
        try {
            await use(stub);
        }
        finally {
            await stub.close();
        }
    },
    cacheDir: async ({}, use) => {
        const dir = await mkdtemp(join(tmpdir(), 'pokeapi-cache-'));
        try {
            await use(dir);
        }
        finally {
            await rm(dir, { recursive: true, force: true });
        }
    },
    makeClient: async ({ stub, cacheDir }, use, info) => {
        const made: { client: ResourceClient; context: APIRequestContext }[] = [];
        try {
            await use(async (o = {}) => {
                // Stub traffic is local: no proxy.
                const context = await request.newContext({ timeout: 15000 });
                const cache = new FileCache(o.cacheDir ?? cacheDir, o.ttlMs ?? env.ttlMs, o.now);
                const client = new ResourceClient(context, o.baseURL ?? stub.baseURL, cache);
                made.push({ client, context });
                return client;
            });
        }
        finally {
            await info.attach('stub-requests', { body: JSON.stringify(made.map((m, i) => ({ client: i + 1, networkRequests: m.client.networkRequests, evidence: m.client.evidence })), null, 2), contentType: 'application/json' });
            for (const m of made)
                await m.context.dispose();
        }
    }
});
export { expect };
