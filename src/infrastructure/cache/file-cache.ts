import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
export interface Entry {
    savedAt: number;
    status: number;
    headers: Record<string, string>;
    body: string;
}
export type Clock = () => number;
function isEntry(x: unknown): x is Entry {
    const e = x as Entry;
    return typeof e === 'object' && e !== null && typeof e.savedAt === 'number' && typeof e.status === 'number'
        && typeof e.headers === 'object' && e.headers !== null && typeof e.body === 'string';
}
export class FileCache {
    /** `now` is injectable so TTL behaviour can be tested with a fake clock. */
    constructor(private directory: string, readonly ttl: number, readonly now: Clock = Date.now) { }
    /** Location of the entry for a URL (SHA-256 of the absolute URL). */
    keyPath(url: string) { return join(this.directory, createHash('sha256').update(url).digest('hex') + '.json'); }
    /**
     * Returns a fresh entry, or undefined for a miss. Missing, expired, unparseable or
     * wrongly shaped entries are misses (the next successful fetch overwrites them).
     * Any other I/O error, such as EACCES, is rethrown rather than hidden.
     */
    async read(url: string): Promise<Entry | undefined> {
        let raw: string;
        try {
            raw = await readFile(this.keyPath(url), 'utf8');
        }
        catch (error) {
            if ((error as NodeJS.ErrnoException).code === 'ENOENT')
                return undefined;
            throw error;
        }
        let x: unknown;
        try {
            x = JSON.parse(raw);
        }
        catch {
            return undefined;
        }
        if (!isEntry(x))
            return undefined;
        return this.now() - x.savedAt < this.ttl ? x : undefined;
    }
    async write(url: string, x: Entry) { await mkdir(this.directory, { recursive: true }); await writeFile(this.keyPath(url), JSON.stringify(x)); }
}
