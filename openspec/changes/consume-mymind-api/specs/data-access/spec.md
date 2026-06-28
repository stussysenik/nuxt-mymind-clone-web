# Spec Delta: data-access

## ADDED Requirements

### Requirement: Shared API is the sole data source
The Nuxt app SHALL read and write all card, search, and graph data exclusively
through the shared `mymind-api` service, and SHALL NOT contain its own database
connection, query logic, or data-access utilities.

#### Scenario: Data flows through the API
- **WHEN** the app loads, creates, or mutates card/search/graph data
- **THEN** the request is issued to `mymind-api` and no SurrealDB or Supabase
  connection is opened from within this repo

#### Scenario: No local data layer remains
- **WHEN** the repository is inspected
- **THEN** `server/utils/cardRepo.ts`, `surreal.ts`, `surrealRepo.ts`,
  `supabaseRepo.ts` and the duplicated `server/api/cards/*`, `server/api/search`,
  `server/api/graph` routes are absent

### Requirement: Typed Eden client seam
The app SHALL consume the API through a single client built with
`createClient(baseUrl, jwt)` from `@mymind/api/client`, with the base URL sourced
from runtime config, giving end-to-end types without code generation.

#### Scenario: Client constructed from runtime config
- **WHEN** the app needs the API client
- **THEN** it builds `createClient(runtimeConfig.public.apiBase, jwt)` from one
  shared seam rather than ad-hoc `$fetch('/api/...')` calls

#### Scenario: Contract drift caught at build time
- **WHEN** the `mymind-api` contract changes in a way the app uses incorrectly
- **THEN** `pnpm typecheck` fails against the Eden types rather than failing at runtime

### Requirement: Authenticated requests
Every data request SHALL carry the native SurrealDB JWT as
`Authorization: Bearer <jwt>`. When no valid token is available the app SHALL fail
closed and SHALL NOT issue an unauthenticated data request.

#### Scenario: Authenticated request carries the token
- **WHEN** an authenticated user triggers any card/search/graph operation
- **THEN** the underlying request includes `Authorization: Bearer <jwt>`

#### Scenario: Missing token fails closed
- **WHEN** no valid JWT is present
- **THEN** the app does not issue the data request and surfaces an unauthenticated state

### Requirement: Card operations via the API
List, get, create, patch, soft-delete, archive, and restore SHALL each map to the
corresponding `mymind-api` endpoint through the Eden client.

#### Scenario: List active cards
- **WHEN** the feed loads cards
- **THEN** the app calls `client.v1.cards.get({ query })` and renders the returned
  cards and total without local filtering against a database

#### Scenario: Create a card
- **WHEN** the user saves a new card
- **THEN** the app calls the client `POST /v1/cards` and renders the created card

#### Scenario: Archive then restore
- **WHEN** the user archives a card and later restores it
- **THEN** the app calls `POST /v1/cards/:id/archive` then `POST /v1/cards/:id/restore`
  via the client, and the card leaves then re-enters the active view

### Requirement: Search and graph via the API
Keyword search and the relationship graph SHALL be served by the API.

#### Scenario: Search
- **WHEN** the user searches
- **THEN** the app calls `client.v1.search.get({ query: { q } })` and renders the results

#### Scenario: Graph
- **WHEN** the graph view opens
- **THEN** the app calls `client.v1.graph.get()` and renders the returned nodes and edges
