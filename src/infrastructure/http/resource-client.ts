import { APIRequestContext } from '@playwright/test';
import { FileCache, Entry } from '../cache/file-cache';
export class ResourceClient {
    readonly evidence: {
        url: string;
        source: 'network' | 'cache';
        status: number;
        savedAt: number;
    }[] = [];
    private readonly inFlight = new Map<string, Promise<Entry>>();
    constructor(private request: APIRequestContext, private base: string, private cache: FileCache) { }
    resolveURL(path: string): URL {
        const url = new URL(path, this.base);
        const allowed = new URL(this.base);
        if (url.origin !== allowed.origin || !url.pathname.startsWith(allowed.pathname))
            throw new Error('Resource URL outside configured API');
        return url;
    }
    async get(path: string): Promise<Entry> {
        const url = this.resolveURL(path);
        let entry = await this.cache.read(url.href);
        let source: 'network' | 'cache' = entry ? 'cache' : 'network';
        if (!entry) {
            let pending = this.inFlight.get(url.href);
            if (!pending) {
                pending = (async () => {
                    const response = await this.request.get(url.href, { maxRedirects: 0 });
                    let fetched: Entry;
                    try {
                        fetched = { savedAt: Date.now(), status: response.status(), headers: response.headers(), body: await response.text() };
                    }
                    finally {
                        await response.dispose();
                    }
                    if (fetched.status === 200 || fetched.status === 404)
                        await this.cache.write(url.href, fetched);
                    return fetched;
                })();
                this.inFlight.set(url.href, pending);
            }
            else {
                source = 'network';
            }
            try {
                entry = await pending;
            }
            finally {
                if (this.inFlight.get(url.href) === pending)
                    this.inFlight.delete(url.href);
            }
        }
        this.evidence.push({ url: url.href, source, status: entry.status, savedAt: entry.savedAt });
        return entry;
    }
    async json<T>(path: string): Promise<T> { const r = await this.get(path); if (r.status !== 200)
        throw new Error(`GET ${path}: HTTP ${r.status}`); if (!r.headers['content-type']?.includes('application/json'))
        throw new Error(`Non-JSON resource: ${path}`); return JSON.parse(r.body) as T; }
}
