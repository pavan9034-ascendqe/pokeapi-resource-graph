import { test as base, expect, request } from '@playwright/test';
import { environment as env } from '../../config/environment';
import { ResourceClient } from '../infrastructure/http/resource-client';
import { FileCache } from '../infrastructure/cache/file-cache';
import { Catalogue } from '../application/catalogue';
import { TestData } from './test-data';
export type ApiConfig = { baseURL: string; cacheDir: string };
export const test = base.extend<{
    apiConfig: ApiConfig;
export interface ApiSettings { baseURL: string; cacheDir: string; }
export const test = base.extend<{
    apiSettings: ApiSettings;
    api: ResourceClient;
    apiBaseURL: string;
    apiCacheDir: string;
    catalogue: Catalogue;
    data: TestData;
    apiBaseURL: string | undefined;
    apiCacheDir: string | undefined;
}>({
    apiBaseURL: [undefined, { option: true }],
    apiCacheDir: [undefined, { option: true }],
    api: async ({ apiBaseURL, apiCacheDir }, use, info) => { const context = await request.newContext({ timeout: 45000, proxy: env.proxy ? { server: env.proxy } : undefined }); const api = new ResourceClient(context, apiBaseURL ?? env.baseURL, new FileCache(apiCacheDir ?? env.cacheDir, env.ttlMs)); try {
    apiBaseURL: string;
    apiCacheDirectory: string;
}>({
    apiConfig: async ({}, use) => { await use({ baseURL: env.baseURL, cacheDir: env.cacheDir }); },
    api: async ({ apiConfig }, use, info) => { const context = await request.newContext({ timeout: 45000, proxy: env.proxy ? { server: env.proxy } : undefined }); const api = new ResourceClient(context, apiConfig.baseURL, new FileCache(apiConfig.cacheDir, env.ttlMs)); try {
    apiBaseURL: [env.baseURL, { option: true }],
    apiCacheDir: [env.cacheDir, { option: true }],
    api: async ({ apiBaseURL, apiCacheDir }, use, info) => { const context = await request.newContext({ timeout: 45000, proxy: env.proxy ? { server: env.proxy } : undefined }); const api = new ResourceClient(context, apiBaseURL, new FileCache(apiCacheDir, env.ttlMs)); try {
    apiCacheDirectory: [env.cacheDir, { option: true }],
    api: async ({ apiBaseURL, apiCacheDirectory }, use, info) => { const context = await request.newContext({ timeout: 45000, proxy: env.proxy ? { server: env.proxy } : undefined }); const api = new ResourceClient(context, apiBaseURL, new FileCache(apiCacheDirectory, env.ttlMs)); try {
    apiOverrides: { baseURL?: string; cacheDir?: string };
}>({
    apiSettings: [{ baseURL: env.baseURL, cacheDir: env.cacheDir }, { option: true }],
    api: async ({ apiSettings }, use, info) => { const context = await request.newContext({ timeout: 45000, proxy: env.proxy ? { server: env.proxy } : undefined }); const api = new ResourceClient(context, apiSettings.baseURL, new FileCache(apiSettings.cacheDir, env.ttlMs)); try {
    apiOverrides: [{}, { option: true }],
    api: async ({ apiOverrides }, use, info) => { const context = await request.newContext({ timeout: 45000, proxy: env.proxy ? { server: env.proxy } : undefined }); const api = new ResourceClient(context, apiOverrides.baseURL ?? env.baseURL, new FileCache(apiOverrides.cacheDir ?? env.cacheDir, env.ttlMs)); try {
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
    }
});
export { expect };
