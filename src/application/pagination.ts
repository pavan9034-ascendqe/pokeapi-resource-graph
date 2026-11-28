import { Catalogue } from './catalogue';
import { Page } from '../domain/models';

export async function walkPokemonPages(catalogue: Catalogue, pageBudget = 3, pageSize = 5): Promise<Page[]> {
    const pages: Page[] = [];
    let page = await catalogue.page(0, pageSize);
    pages.push(page);

    while (pages.length < pageBudget && page.next) {
        page = await catalogue.api.json<Page>(page.next);
        pages.push(page);
    }

    return pages;
}
