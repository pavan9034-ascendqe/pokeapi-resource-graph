import { ResourceClient } from '../infrastructure/http/resource-client';
import { Page, Pokemon, Species, Evolution } from '../domain/models';
import { validatePokemon } from '../domain/validation/pokemon';
export class Catalogue {
    constructor(readonly api: ResourceClient) { }
    async pokemon(key: string | number): Promise<Pokemon> { return validatePokemon(await this.api.json<unknown>(`pokemon/${key}/`)); }
    page(offset = 0, limit = 5) { return this.api.json<Page>(`pokemon/?offset=${offset}&limit=${limit}`); }
    async lineage(key: string | number) { const pokemon = await this.pokemon(key); const species = await this.api.json<Species>(pokemon.species.url); const evolution = await this.api.json<Evolution>(species.evolution_chain.url); return { pokemon, species, evolution }; }
}
