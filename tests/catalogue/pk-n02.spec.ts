import { createServer } from 'node:http';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { request } from '@playwright/test';
import { test as base, expect } from '../../src/fixtures/api.fixture';
import { Catalogue } from '../../src/application/catalogue';
import { Page } from '../../src/domain/models';
import { FileCache } from '../../src/infrastructure/cache/file-cache';
import { ResourceClient } from '../../src/infrastructure/http/resource-client';

type StubServer = { baseURL: string; requests: string[] };

const test = base.extend<{ stubServer: StubServer; api: ResourceClient }>({
    stubServer: async ({}, use) => {
        const requests: string[] = [];
        const server = createServer((req, res) => {
            const address = server.address();
            if (!address || typeof address === 'string') {
                res.writeHead(500).end();
                return;
            }
            const baseURL = `http://127.0.0.1:${address.port}/api/v2/`;
            const initialURL = `${baseURL}pokemon/?offset=0&limit=5`;
            const secondURL = `${baseURL}pokemon/?offset=1&limit=5`;
            const url = new URL(req.url ?? '/', baseURL);
            requests.push(url.href);
            const body: Page = {
                count: 2,
                next: url.searchParams.get('offset') === '0' ? secondURL : initialURL,
                previous: null,
                results: []
            };
            res.writeHead(200, { 'content-type': 'application/json' });
            res.end(JSON.stringify(body));
        });
        await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
        const address = server.address();
        if (!address || typeof address === 'string')
            throw new Error('Local pagination stub did not bind to a TCP port');
        const baseURL = `http://127.0.0.1:${address.port}/api/v2/`;
        try {
            await use({ baseURL, requests });
        }
        finally {
            await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
        }
    },
    api: async ({ stubServer }, use) => {
        const cacheDir = await mkdtemp(join(tmpdir(), 'pk-n02-cache-'));
        const context = await request.newContext();
        try {
            await use(new ResourceClient(context, stubServer.baseURL, new FileCache(cacheDir, 60_000)));
        }
        finally {
            await context.dispose();
            await rm(cacheDir, { recursive: true, force: true });
        }
    }
});

test.describe('PK-N02 Repeated URL cycle guard', () => {
    test('Stops pagination when a next link repeats a visited URL', async ({ catalogue, stubServer }) => {
        await test.step('Walk local stub pages until the repeated URL is detected', async () => {
            const firstURL = `${stubServer.baseURL}pokemon/?offset=0&limit=5`;
            const secondURL = `${stubServer.baseURL}pokemon/?offset=1&limit=5`;
            await expect(catalogue.walkPages(0, 5)).rejects.toThrow(`Pagination cycle detected: ${firstURL}`);
            expect(stubServer.requests).toEqual([firstURL, secondURL]);
            expect(stubServer.requests).toHaveLength(2);
        });
    });
});
