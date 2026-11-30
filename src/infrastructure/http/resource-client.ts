import { APIRequestContext } from '@playwright/test';
import { FileCache, Entry } from '../cache/file-cache';
export type Source = 'network' | 'cache' | 'shared';
export class ResourceClient {
    readonly evidence: {
        url: string;
        source: Source;
        status: number;
        savedAt: number;
    }[] = [];
    /** Number of HTTP requests this client actually sent. */
    networkRequests = 0;
    private inflight = new Map<string, Promise<{ entry: Entry; source: Source }>>();
    constructor(private request: APIRequestContext, private base: string, readonly cache: FileCache) { }
    /** Resolves a relative or absolute resource URL and rejects anything outside the configured API. */
    resolve(path: string): URL {
        const url = new URL(path, this.base);
        const allowed = new URL(this.base);
        if (url.origin !== allowed.origin || !url.pathname.startsWith(allowed.pathname))
            throw new Error('Resource URL outside configured API');
        return url;
    }
    /**
     * Concurrent calls for the same URL share one lookup and at most one HTTP request.
     * The shared promise is dropped once settled, so failures are never reused later.
     */
    async get(path: string): Promise<Entry> {
        const url = this.resolve(path);
        let pending = this.inflight.get(url.href);
        const shared = pending !== undefined;
        if (!pending) {
            pending = this.load(url.href).finally(() => this.inflight.delete(url.href));
            this.inflight.set(url.href, pending);
        }
        const { entry, source } = await pending;
        this.evidence.push({ url: url.href, source: shared ? 'shared' : source, status: entry.status, savedAt: entry.savedAt });
        return entry;
    }
    private async load(href: string): Promise<{ entry: Entry; source: Source }> {
        const cached = await this.cache.read(href);
        if (cached)
            return { entry: cached, source: 'cache' };
        this.networkRequests++;
        const response = await this.request.get(href, { maxRedirects: 0 });
        let entry: Entry;
        try {
            entry = { savedAt: this.cache.now(), status: response.status(), headers: response.headers(), body: await response.text() };
        }
        finally {
            await response.dispose();
        }
        if (entry.status === 200 || entry.status === 404)
            await this.cache.write(href, entry);
        return { entry, source: 'network' };
    }
    async json<T>(path: string): Promise<T> { const r = await this.get(path); if (r.status !== 200)
        throw new Error(`GET ${path}: HTTP ${r.status}`); if (!r.headers['content-type']?.includes('application/json'))
        throw new Error(`Non-JSON resource: ${path}`); return JSON.parse(r.body) as T; }
}
