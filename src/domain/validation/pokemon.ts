import { Pokemon } from '../models';

const isRecord = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null && !Array.isArray(value);

function fail(path: string, expected: string): never {
    throw new TypeError(`Invalid Pokémon response at ${path}: expected ${expected}`);
}

function record(value: unknown, path: string): Record<string, unknown> {
    if (!isRecord(value)) fail(path, 'an object');
    return value;
}

function array(value: unknown, path: string): unknown[] {
    if (!Array.isArray(value)) fail(path, 'an array');
    return value;
}

function string(value: unknown, path: string): void {
    if (typeof value !== 'string') fail(path, 'a string');
}

function integer(value: unknown, path: string, minimum?: number, maximum?: number): void {
    if (!Number.isInteger(value)) fail(path, 'an integer');
    if (minimum !== undefined && (value as number) < minimum) fail(path, `an integer of at least ${minimum}`);
    if (maximum !== undefined && (value as number) > maximum) fail(path, `an integer of at most ${maximum}`);
}

function link(value: unknown, path: string): void {
    const item = record(value, path);
    string(item.name, `${path}.name`);
    string(item.url, `${path}.url`);
    try {
        new URL(item.url as string);
    } catch {
        fail(`${path}.url`, 'a valid URI');
    }
}

function validateStat(value: unknown, path: string): void {
    const stat = record(value, path);
    integer(stat.base_stat, `${path}.base_stat`, 1, 255);
    integer(stat.effort, `${path}.effort`, 0, 255);
    link(stat.stat, `${path}.stat`);
}

function validateType(value: unknown, path: string): void {
    const type = record(value, path);
    integer(type.slot, `${path}.slot`, 1, 2);
    link(type.type, `${path}.type`);
}

function validateGameIndices(value: unknown, path: string): void {
    array(value, path).forEach((item, index) => {
        const itemPath = `${path}[${index}]`;
        const gameIndex = record(item, itemPath);
        integer(gameIndex.game_index, `${itemPath}.game_index`, 0, 2147483647);
        link(gameIndex.version, `${itemPath}.version`);
    });
}

function validateStats(value: unknown, path: string): void {
    array(value, path).forEach((item, index) => validateStat(item, `${path}[${index}]`));
}

function validateTypes(value: unknown, path: string): void {
    array(value, path).forEach((item, index) => validateType(item, `${path}[${index}]`));
}

function validateGeneration(value: unknown, path: string): void {
    link(value, path);
}

function validateHistoricalStats(value: unknown, path: string): void {
    array(value, path).forEach((item, index) => {
        const itemPath = `${path}[${index}]`;
        const historical = record(item, itemPath);
        validateGeneration(historical.generation, `${itemPath}.generation`);
        validateStats(historical.stats, `${itemPath}.stats`);
    });
}

function validateHistoricalTypes(value: unknown, path: string): void {
    array(value, path).forEach((item, index) => {
        const itemPath = `${path}[${index}]`;
        const historical = record(item, itemPath);
        validateGeneration(historical.generation, `${itemPath}.generation`);
        validateTypes(historical.types, `${itemPath}.types`);
    });
}

function validateHistoricalAbilities(value: unknown, path: string): void {
    array(value, path).forEach((item, index) => {
        const itemPath = `${path}[${index}]`;
        const historical = record(item, itemPath);
        validateGeneration(historical.generation, `${itemPath}.generation`);
        validateAbilities(historical.abilities, `${itemPath}.abilities`, true);
    });
}

function validateAbilities(value: unknown, path: string, nullableLinks = false): void {
    array(value, path).forEach((item, index) => {
        const itemPath = `${path}[${index}]`;
        const ability = record(item, itemPath);
        const target = ability.ability;
        if (nullableLinks && target === null) {
            // Historical ability slots may have been empty.
        } else {
            link(target, `${itemPath}.ability`);
        }
        integer(ability.slot, `${itemPath}.slot`, 1, 3);
        if ('is_hidden' in ability && typeof ability.is_hidden !== 'boolean') fail(`${itemPath}.is_hidden`, 'a boolean');
    });
}

function validateHeldItems(value: unknown, path: string): void {
    array(value, path).forEach((item, index) => {
        const itemPath = `${path}[${index}]`;
        const heldItem = record(item, itemPath);
        link(heldItem.item, `${itemPath}.item`);
        array(heldItem.version_details, `${itemPath}.version_details`).forEach((detail, detailIndex) => {
            const detailPath = `${itemPath}.version_details[${detailIndex}]`;
            const versionDetail = record(detail, detailPath);
            integer(versionDetail.rarity, `${detailPath}.rarity`);
            link(versionDetail.version, `${detailPath}.version`);
        });
    });
}

function validateMoves(value: unknown, path: string): void {
    array(value, path).forEach((item, index) => {
        const itemPath = `${path}[${index}]`;
        const move = record(item, itemPath);
        link(move.move, `${itemPath}.move`);
        array(move.version_group_details, `${itemPath}.version_group_details`).forEach((detail, detailIndex) => {
            const detailPath = `${itemPath}.version_group_details[${detailIndex}]`;
            const groupDetail = record(detail, detailPath);
            integer(groupDetail.level_learned_at, `${detailPath}.level_learned_at`);
            link(groupDetail.move_learn_method, `${detailPath}.move_learn_method`);
            link(groupDetail.version_group, `${detailPath}.version_group`);
            if ('order' in groupDetail && groupDetail.order !== null) integer(groupDetail.order, `${detailPath}.order`);
            if ('enhancement_level' in groupDetail && groupDetail.enhancement_level !== null) integer(groupDetail.enhancement_level, `${detailPath}.enhancement_level`);
        });
    });
}

/** Runtime guard for the required fields in PokéAPI's Pokémon response contract. */
export function validatePokemon(value: unknown): Pokemon {
    const pokemon = record(value, 'pokemon');
    const required = [
        'abilities', 'cries', 'forms', 'game_indices', 'held_items', 'id',
        'location_area_encounters', 'moves', 'name', 'past_abilities',
        'past_stats', 'past_types', 'species', 'sprites', 'stats', 'types'
    ];
    for (const field of required) {
        if (!(field in pokemon)) fail(field, 'a present required field');
    }

    integer(pokemon.id, 'id', 1);
    string(pokemon.name, 'name');
    if ((pokemon.name as string).length > 200) fail('name', 'a string of at most 200 characters');
    string(pokemon.location_area_encounters, 'location_area_encounters');
    if ('height' in pokemon && pokemon.height !== null) integer(pokemon.height, 'height', 0, 32767);
    if ('weight' in pokemon && pokemon.weight !== null) integer(pokemon.weight, 'weight', 0, 32767);
    if ('order' in pokemon && pokemon.order !== null) integer(pokemon.order, 'order', -1, 32767);
    if ('base_experience' in pokemon && pokemon.base_experience !== null) integer(pokemon.base_experience, 'base_experience', 0, 32767);
    if ('is_default' in pokemon && typeof pokemon.is_default !== 'boolean') fail('is_default', 'a boolean');
    link(pokemon.species, 'species');

    for (const field of ['abilities', 'forms', 'game_indices', 'held_items', 'moves', 'past_abilities', 'past_stats', 'past_types', 'stats', 'types']) {
        array(pokemon[field], field);
    }

    const cries = record(pokemon.cries, 'cries');
    for (const field of ['latest', 'legacy']) {
        if (cries[field] !== null) string(cries[field], `cries.${field}`);
    }

    const sprites = record(pokemon.sprites, 'sprites');
    for (const field of ['back_default', 'back_female', 'back_shiny', 'back_shiny_female', 'front_default', 'front_female', 'front_shiny', 'front_shiny_female']) {
        if (!(field in sprites)) fail(`sprites.${field}`, 'a present required field');
        if (sprites[field] !== null) string(sprites[field], `sprites.${field}`);
    }

    array(pokemon.forms, 'forms').forEach((item, index) => {
        const path = `forms[${index}]`;
        const form = record(item, path);
        string(form.name, `${path}.name`);
        string(form.url, `${path}.url`);
    });
    validateAbilities(pokemon.abilities, 'abilities');
    validateHistoricalAbilities(pokemon.past_abilities, 'past_abilities');
    validateStats(pokemon.stats, 'stats');
    validateTypes(pokemon.types, 'types');
    validateHistoricalStats(pokemon.past_stats, 'past_stats');
    validateHistoricalTypes(pokemon.past_types, 'past_types');
    validateGameIndices(pokemon.game_indices, 'game_indices');
    validateHeldItems(pokemon.held_items, 'held_items');
    validateMoves(pokemon.moves, 'moves');

    // The existing model represents these frequently used fields; this assertion
    // keeps the runtime-checked result compatible with the established API.
    return pokemon as unknown as Pokemon;
}
