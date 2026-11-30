import { test, expect } from '../../src/fixtures/api.fixture';
import { walkPages } from '../../src/application/pagination';
test('PK-N01 Bounded pagination walker', async ({ api }) => {
    const r = await walkPages(api, 'pokemon/?offset=0&limit=5', { maxPages: 3 });
    expect(r.pages).toHaveLength(3);
    expect(r.names).toHaveLength(15);
    expect(new Set(r.names).size).toBe(15);
    // Stopped by the page budget even though another page exists.
    expect(r.stoppedBy).toBe('budget');
    expect(r.pages[2].next).toBeTruthy();
    expect(api.evidence.map(e => e.url)).toHaveLength(3);
});
