import { Faker, en } from '@faker-js/faker';

/**
 * Seeded Faker test data. Each test gets its own seed, recorded in the
 * "test-data" attachment; set FAKER_SEED to replay a run exactly.
 * Ranges are bounded so every value has a known, assertable outcome and
 * the number of distinct URLs (and therefore live requests) stays small.
 */
export class TestData {
    readonly faker: Faker;
    constructor(readonly seed: number) {
        this.faker = new Faker({ locale: [en] });
        this.faker.seed(seed);
    }
    static fromEnv() {
        const fixed = Number(process.env.FAKER_SEED);
        return new TestData(Number.isInteger(fixed) ? fixed : Math.floor(Math.random() * 2 ** 31));
    }
    /** Page size within the API's normal range. */
    pageLimit() { return this.faker.number.int({ min: 2, max: 20 }); }
    /** A Generation I National Dex ID (1–151): always exists and the default form shares the species name. */
    knownPokemonId() { return this.faker.number.int({ min: 1, max: 151 }); }
    /** A name that cannot be a real resource: fixed prefix plus random lowercase alphanumerics. */
    unknownPokemonName() { return `mysdet-${this.faker.string.alphanumeric({ length: 12, casing: 'lower' })}-zz`; }
    /** A numeric ID far above any published resource ID. */
    unknownPokemonId() { return this.faker.number.int({ min: 10_000_000, max: 99_999_999 }); }
    pick<T>(items: readonly T[]) { return this.faker.helpers.arrayElement(items); }
}
