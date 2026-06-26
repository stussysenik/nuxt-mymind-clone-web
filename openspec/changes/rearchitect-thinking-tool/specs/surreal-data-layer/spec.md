## ADDED Requirements

### Requirement: SurrealDB is the single source of truth
The system SHALL persist all cards, spaces, and relationships in SurrealDB, and SHALL NOT depend on Supabase or Pinecone for storage once migration is verified.

#### Scenario: Card written to Surreal
- **WHEN** a card is saved
- **THEN** it is created as a `card` document in SurrealDB and is retrievable by id from Surreal alone

#### Scenario: Pinecone removed
- **WHEN** the data layer is in use
- **THEN** no request is made to Pinecone or Supabase, and vector similarity is served by the Surreal HNSW index

### Requirement: All data access goes through an Effect.ts typed layer
The system SHALL access SurrealDB exclusively through Effect programs whose error channel is typed (`SurrealError | NotFound | ValidationError`), with retries on transient failures.

#### Scenario: Transient connection failure
- **WHEN** a Surreal query fails with a transient error
- **THEN** the effect retries on an exponential schedule up to a cap before surfacing a typed `SurrealError`

#### Scenario: Missing record
- **WHEN** a handler requests a card id that does not exist
- **THEN** the effect fails with `NotFound` and the API responds `404`, with no thrown/unhandled exception

### Requirement: Schema defines documents, graph edges, and a vector index
The system SHALL define the Surreal schema for `card` and `space` documents, `related` graph edges with `weight` and `kind`, and an HNSW cosine index on `card.embedding`.

#### Scenario: Vector index present
- **WHEN** the schema is applied
- **THEN** an HNSW index over `card.embedding` exists with cosine distance and the embedding dimension matching the configured NIM model

### Requirement: Existing Supabase data is migrated losslessly
The system SHALL provide a resumable migration that copies every existing Supabase `card` into SurrealDB without data loss.

#### Scenario: Resumable migration
- **WHEN** the migration is interrupted and re-run
- **THEN** it resumes from the last processed `created_at` cursor and does not duplicate already-migrated cards

#### Scenario: Field fidelity
- **WHEN** a card is migrated
- **THEN** its type, title, content, url, image_url, tags, metadata, and timestamps (including `deleted_at`/`archived_at`) are preserved exactly
