import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
export interface Entry {
    savedAt: number;
    status: number;
    headers: Record<string, string>;
    body: string;
}
export class FileCache {
    constructor(private directory: string, private ttl: number) { }
    private path(url: string) { return join(this.directory, createHash('sha256').update(url).digest('hex') + '.json'); }
    async read(url: string): Promise<Entry | undefined> { try {
        const x: Entry = JSON.parse(await readFile(this.path(url), 'utf8'));
        if (Date.now() - x.savedAt < this.ttl)
            return x;
    }
    catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'ENOENT' && !(error instanceof SyntaxError))
            throw error;
    } return undefined; }
    async write(url: string, x: Entry) { await mkdir(this.directory, { recursive: true }); await writeFile(this.path(url), JSON.stringify(x)); }
}
