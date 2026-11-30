import { ResourceClient } from '../infrastructure/http/resource-client';
import { Page } from '../domain/models';

export class PaginationCycleError extends Error {
    constructor(readonly url: string, readonly pagesFetched: number) {
        super(`Pagination cycle: ${url} was already visited after ${pagesFetched} page(s)`);
        this.name = 'PaginationCycleError';
    }
}
export interface WalkResult {
    pages: Page[];
    names: string[];
    /** 'budget' when maxPages was reached while next was still set; 'end' when next was null. */
    stoppedBy: 'budget' | 'end';
}
/**
 * Follows `next` links from a first page, fetching at most `maxPages` pages.
 * A next URL that was already visited raises PaginationCycleError before any request is sent.
 */
export async function walkPages(api: ResourceClient, firstPath: string, { maxPages }: { maxPages: number }): Promise<WalkResult> {
    if (!Number.isInteger(maxPages) || maxPages < 1)
        throw new Error(`maxPages must be a positive integer, got ${maxPages}`);
    const visited = new Set<string>();
    const pages: Page[] = [];
    let next: string | null = firstPath;
    while (next !== null) {
        if (pages.length >= maxPages)
            return { pages, names: pages.flatMap(p => p.results.map(r => r.name)), stoppedBy: 'budget' };
        const href = api.resolve(next).href;
        if (visited.has(href))
            throw new PaginationCycleError(href, pages.length);
        visited.add(href);
        const page: Page = await api.json<Page>(href);
        pages.push(page);
        next = page.next;
    }
    return { pages, names: pages.flatMap(p => p.results.map(r => r.name)), stoppedBy: 'end' };
}
