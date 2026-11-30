import { Pokemon } from '../models';

export interface Issue {
    path: string;
    expected: string;
    actual: string;
}
export class ValidationError extends Error {
    constructor(readonly resource: string, readonly issues: Issue[]) {
        super(`Invalid ${resource}: ` + issues.map(i => `${i.path} expected ${i.expected}, got ${i.actual}`).join('; '));
        this.name = 'ValidationError';
    }
}
const describe = (v: unknown) => v === null ? 'null' : Array.isArray(v) ? 'array' : v === undefined ? 'missing' : typeof v;
type Check = (v: unknown) => boolean;
const integer: Check = v => Number.isInteger(v);
const positiveInt: Check = v => Number.isInteger(v) && (v as number) > 0;
const nonNegativeInt: Check = v => Number.isInteger(v) && (v as number) >= 0;
const nonEmptyString: Check = v => typeof v === 'string' && v.length > 0;
const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Runtime check of the Pokemon fields this suite relies on. Collects every issue, then throws once. */
export function validatePokemon(x: unknown): Pokemon {
    const issues: Issue[] = [];
    const field = (path: string, v: unknown, ok: Check, expected: string) => { if (!ok(v)) issues.push({ path, expected, actual: describe(v) }); };
    const link = (path: string, v: unknown) => {
        if (!isObject(v)) { issues.push({ path, expected: 'object {name, url}', actual: describe(v) }); return; }
        field(`${path}.name`, v.name, nonEmptyString, 'non-empty string');
        field(`${path}.url`, v.url, nonEmptyString, 'non-empty string');
    };
    const list = (path: string, v: unknown, each: (item: Record<string, unknown>, p: string) => void) => {
        if (!Array.isArray(v) || v.length === 0) { issues.push({ path, expected: 'non-empty array', actual: describe(v) }); return; }
        v.forEach((item, i) => isObject(item) ? each(item, `${path}[${i}]`) : issues.push({ path: `${path}[${i}]`, expected: 'object', actual: describe(item) }));
    };
    if (!isObject(x))
        throw new ValidationError('pokemon', [{ path: '$', expected: 'object', actual: describe(x) }]);
    field('id', x.id, positiveInt, 'positive integer');
    field('name', x.name, nonEmptyString, 'non-empty string');
    field('height', x.height, nonNegativeInt, 'non-negative integer');
    field('weight', x.weight, nonNegativeInt, 'non-negative integer');
    link('species', x.species);
    list('types', x.types, (t, p) => { field(`${p}.slot`, t.slot, positiveInt, 'positive integer'); link(`${p}.type`, t.type); });
    list('abilities', x.abilities, (a, p) => link(`${p}.ability`, a.ability));
    list('stats', x.stats, (s, p) => { field(`${p}.base_stat`, s.base_stat, integer, 'integer'); link(`${p}.stat`, s.stat); });
    if (issues.length)
        throw new ValidationError('pokemon', issues);
    return x as unknown as Pokemon;
}
