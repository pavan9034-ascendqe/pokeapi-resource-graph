# Project 7 — PokéAPI resource graph

Pure TypeScript / Playwright API test repository. Website: https://pokeapi.co/.
API: https://pokeapi.co/api/v2/. Official docs: https://pokeapi.co/docs/v2.
No UI automation, browser installation, credentials, mutations or account cleanup.

## Run
Requires Node.js 22+ and npm. From this repository root:
```sh
npm ci
npm run typecheck
npm test
```
If your network requires a proxy, set TEST_PROXY to its URL. In this validation environment:
```sh
TEST_PROXY="$HTTPS_PROXY" npm test
```
Copy .env.example to .env if needed. Do not commit private proxy credentials.

## Architecture
- config: environment and cache policy.
- src/domain: selected resource interfaces; these are not runtime schema validation.
- src/infrastructure/http: GET transport, same-origin/base-path guard, request evidence.
- src/infrastructure/cache: SHA-256 URL keys, local disk responses and 24-hour TTL.
- src/application: catalogue access and multi-hop lineage traversal.
- src/fixtures: per-test request context, JSON evidence attachment and seeded Faker test data.
- tests/catalogue, tests/relations, tests/negative: 16 baseline specifications.
- .github/workflows: manual CI execution with report upload.

## Test data (Faker)
src/fixtures/test-data.ts supplies seeded @faker-js/faker values through the `data` fixture. Ranges are bounded so every value has a known outcome:
- PK-01–03, 13, 14: random page size 2–20 (PK-13 also follows a random listed entry).
- PK-04–08: random Generation I pokemon (ID 1–151); PK-07/08 follow a random ability/type of it.
- PK-15/16: random unknown name (`mysdet-<12 chars>-zz`) and unknown ID (10,000,000–99,999,999).
- PK-09–12 keep fixed inputs because they assert exact known data.

Each test records its seed as a `faker-seed` annotation (HTML report, JUnit property) and a `test-data` attachment. Replay a run exactly:
```sh
FAKER_SEED=12345 npm test
```
Random inputs create new URLs, so the first use of each is a live request; later runs reuse the 24-hour cache.

## Cache and execution semantics
PokéAPI requests local caching. Responses with HTTP 200 or 404 are cached for 24 hours under .cache/pokeapi. Later tests and runs can use the cache; a passing cached test is not a fresh availability probe. Each attachment records URL, status, network/cache source, and original fetch time. CACHE_DIR changes the directory. Leave the cache intact for normal development. Use a new empty directory only for a deliberate live revalidation, not frequent automated polling.

One worker, no retries, bounded page size and no load testing. Other HTTP errors are not cached. Redirects are not followed. Corrupt cache JSON currently fails explicitly; cache recovery and concurrency improvements are evaluation requirements. No shared-service writes are performed.

## Reports
HTML: playwright-report/index.html. JUnit: test-results/junit.xml. Request metadata appears in per-test HTML attachments. A failed assertion remains a failure; the client does not heal tests or relax contracts.
