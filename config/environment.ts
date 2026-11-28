import 'dotenv/config';
export const environment = { baseURL: 'https://pokeapi.co/api/v2/', proxy: process.env.TEST_PROXY, cacheDir: process.env.CACHE_DIR ?? '.cache/pokeapi', ttlMs: 86400000 };
