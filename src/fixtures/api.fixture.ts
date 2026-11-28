import { test as base, expect, request } from '@playwright/test';
import { environment as env } from '../../config/environment';
import { ResourceClient } from '../infrastructure/http/resource-client';
import { FileCache } from '../infrastructure/cache/file-cache';
import { Catalogue } from '../application/catalogue';
export const test = base.extend<{
    api: ResourceClient;
    catalogue: Catalogue;
}>({
    api: async ({}, use, info) => { const context = await request.newContext({ timeout: 45000, proxy: env.proxy ? { server: env.proxy } : undefined }); const api = new ResourceClient(context, env.baseURL, new FileCache(env.cacheDir, env.ttlMs)); try {
        await use(api);
    }
    finally {
        await info.attach('resource-requests', { body: JSON.stringify(api.evidence, null, 2), contentType: 'application/json' });
        await context.dispose();
    } },
    catalogue: async ({ api }, use) => { await use(new Catalogue(api)); }
});
export { expect };
