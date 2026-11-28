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
- src/fixtures: per-test request context and JSON evidence attachment.
- tests/catalogue, tests/relations, tests/negative: 16 baseline specifications.
- .github/workflows: manual CI execution with report upload.

## Cache and execution semantics
PokéAPI requests local caching. Responses with HTTP 200 or 404 are cached for 24 hours under .cache/pokeapi. Later tests and runs can use the cache; a passing cached test is not a fresh availability probe. Each attachment records URL, status, network/cache source, and original fetch time. CACHE_DIR changes the directory. Leave the cache intact for normal development. Use a new empty directory only for a deliberate live revalidation, not frequent automated polling.

One worker, no retries, bounded page size and no load testing. Other HTTP errors are not cached. Redirects are not followed. Corrupt cache JSON currently fails explicitly; cache recovery and concurrency improvements are evaluation requirements. No shared-service writes are performed.

## Reports
HTML: playwright-report/index.html. JUnit: test-results/junit.xml. Request metadata appears in per-test HTML attachments. A failed assertion remains a failure; the client does not heal tests or relax contracts.
