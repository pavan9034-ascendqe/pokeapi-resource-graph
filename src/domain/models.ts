export interface Link {
    name: string;
    url: string;
}
export interface Entity {
    id: number;
    name: string;
}
export interface Page {
    count: number;
    next: string | null;
    previous: string | null;
    results: Link[];
}
export interface Pokemon extends Entity {
    height: number;
    weight: number;
    species: Link;
    types: {
        slot: number;
        type: Link;
    }[];
    abilities: {
        ability: Link;
    }[];
    stats: {
        base_stat: number;
        stat: Link;
    }[];
}
export interface Species extends Entity {
    evolution_chain: {
        url: string;
    };
    varieties: {
        is_default: boolean;
        pokemon: Link;
    }[];
    names: {
        name: string;
        language: Link;
    }[];
}
export interface Ability extends Entity {
    pokemon: {
        pokemon: Link;
    }[];
}
export interface Type extends Entity {
    pokemon: {
        pokemon: Link;
    }[];
}
export interface EvolutionNode {
    species: Link;
    evolves_to: EvolutionNode[];
}
export interface Evolution {
    id: number;
    chain: EvolutionNode;
}
export interface Move extends Entity {
    type: Link;
    power: number | null;
    damage_class: Link;
}
export interface Berry extends Entity {
    item: Link;
    firmness: Link;
}
export interface BerryFirmness extends Entity {
    berries: Link[];
}
export interface Item extends Entity {
    category: Link;
}
export interface Generation extends Entity {
    pokemon_species: Link[];
    main_region: Link;
}
export interface Region extends Entity {
    main_generation: Link;
}
