import { createServer, Server } from 'node:http';
import { AddressInfo } from 'node:net';

export interface StubResponse {
    status?: number;
    json?: unknown;
    /** Raw body; overrides json. */
    body?: string;
    contentType?: string;
    delayMs?: number;
}

/**
 * Local HTTP stub for framework tests. Routes are matched on path + query
 * (e.g. "/api/v2/pokemon/?offset=0&limit=5"); every request is counted.
 */
export class StubServer {
    private routes = new Map<string, StubResponse>();
    private counts = new Map<string, number>();
    private constructor(private server: Server, readonly origin: string) { }

    static async start(): Promise<StubServer> {
        let stub!: StubServer;
        const server = createServer((req, res) => stub.handle(req.url ?? '/', res));
        await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
        const { port } = server.address() as AddressInfo;
        stub = new StubServer(server, `http://127.0.0.1:${port}`);
        return stub;
    }
    /** API base URL served by the stub, shaped like the real one. */
    get baseURL() { return `${this.origin}/api/v2/`; }
    route(pathAndQuery: string, response: StubResponse) { this.routes.set(pathAndQuery, response); return this; }
    hits(pathAndQuery: string) { return this.counts.get(pathAndQuery) ?? 0; }
    get totalHits() { return [...this.counts.values()].reduce((a, b) => a + b, 0); }

    private handle(path: string, res: import('node:http').ServerResponse) {
        this.counts.set(path, this.hits(path) + 1);
        const r = this.routes.get(path) ?? { status: 404, json: { detail: 'Not found.' } };
        const send = () => {
            const body = r.body ?? JSON.stringify(r.json ?? null);
            res.writeHead(r.status ?? 200, { 'content-type': r.contentType ?? 'application/json; charset=utf-8' });
            res.end(body);
        };
        if (r.delayMs) setTimeout(send, r.delayMs); else send();
    }
    async close() {
        this.server.closeAllConnections();
        await new Promise<void>(resolve => this.server.close(() => resolve()));
    }
}
