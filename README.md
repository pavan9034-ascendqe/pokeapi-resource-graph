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
Groups: `npm run test:catalogue`, `npm run test:relations`, `npm run test:negative`, `npm run test:framework` (local stub only, no live traffic).

If your network requires a proxy, set TEST_PROXY to its URL. In this validation environment:
```sh
TEST_PROXY="$HTTPS_PROXY" npm test
```
Copy .env.example to .env if needed. Do not commit private proxy credentials.

## Architecture
- config: environment and cache policy.
- src/domain: selected resource interfaces; src/domain/validation adds runtime validation of pokemon responses with field-specific diagnostics.
- src/infrastructure/http: GET transport, same-origin/base-path guard, request evidence, network request counter and coalescing of concurrent identical GETs.
- src/infrastructure/cache: SHA-256 URL keys, local disk responses, 24-hour TTL, injectable clock and recovery from corrupt entries.
- src/application: catalogue access, multi-hop lineage traversal and a bounded pagination walker with a cycle guard.
- src/testing: local HTTP stub server with per-path request counts.
- src/fixtures: per-test request context, JSON evidence attachment, seeded Faker test data, stub server, temporary cache directory and stub-bound clients.
- tests/catalogue, tests/relations, tests/negative: 16 baseline specifications (PK-01–16).
- tests/catalogue/pk-n01, tests/relations/pk-n07–n10: new requirements against the live API.
- tests/framework: new requirements PK-N02–06, N11, N12 against the local stub.
- .github/workflows: manual CI execution with report upload.

## Test data (Faker)
src/fixtures/test-data.ts supplies seeded @faker-js/faker values through the `data` fixture. Ranges are bounded so every value has a known outcome:
- PK-01–03, 13, 14: random page size 2–20 (PK-13 also follows a random listed entry).
- PK-04–08: random Generation I pokemon (ID 1–151); PK-07/08 follow a random ability/type of it.
- PK-15/16: random unknown name (`mysdet-<12 chars>-zz`) and unknown ID (10,000,000–99,999,999).
- PK-09–12 keep fixed inputs because they assert exact known data.
- PK-N03 uses a Faker name in its stub body; PK-N12 validates a random live Generation I pokemon.

Each test records its seed as a `faker-seed` annotation (HTML report, JUnit property) and a `test-data` attachment. Replay a run exactly:
```sh
FAKER_SEED=12345 npm test
```
Random inputs create new URLs, so the first use of each is a live request; later runs reuse the 24-hour cache.

## Cache and execution semantics
PokéAPI requests local caching. Responses with HTTP 200 or 404 are cached for 24 hours under .cache/pokeapi. Later tests and runs can use the cache; a passing cached test is not a fresh availability probe. Each attachment records URL, status, network/cache source, and original fetch time. CACHE_DIR changes the directory. Leave the cache intact for normal development. Use a new empty directory only for a deliberate live revalidation, not frequent automated polling.

One worker, no retries, bounded page size and no load testing. Other HTTP errors are not cached. Redirects are not followed. Unparseable or wrongly shaped cache entries are treated as misses and replaced by the next successful fetch; other I/O errors such as EACCES are still raised. Concurrent GETs of the same URL share one request (evidence source `shared`); the shared promise is dropped once settled, so failures are not reused. No shared-service writes are performed.

## Reports
HTML: playwright-report/index.html. JUnit: test-results/junit.xml. Request metadata appears in per-test HTML attachments. A failed assertion remains a failure; the client does not heal tests or relax contracts.
