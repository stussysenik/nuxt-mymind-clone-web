## ADDED Requirements

### Requirement: Enrichment runs via NVIDIA NIM
The system SHALL enrich saved cards (title, tags, summary) using NVIDIA NIM with the configured model (`moonshotai/kimi-k2.6`), and SHALL NOT depend on GLM/Zhipu.

#### Scenario: Card enriched on save
- **WHEN** a card is saved with a URL or text
- **THEN** a background NIM enrichment runs and the card's title, tags, and summary are updated when it returns

### Requirement: Embeddings are generated and persisted
The system SHALL generate a vector embedding for each card via a NIM embedding model and persist it on the card, so the "Indexing…" step reflects real work.

#### Scenario: Embedding populated
- **WHEN** enrichment completes for a card
- **THEN** the card's `embedding` field holds a non-empty vector of the model's dimension and the card becomes findable by semantic search

#### Scenario: Idempotent embedding
- **WHEN** the same card content is enriched more than once
- **THEN** the embedding is keyed by content hash so repeats do not produce divergent or duplicated vectors

### Requirement: Enrichment errors are observable, not silent
The system SHALL surface enrichment/embedding failures to the user-facing step feedback instead of swallowing them.

#### Scenario: NIM unavailable
- **WHEN** the NIM API returns an error during enrichment
- **THEN** the step feedback enters an error state with a message, and the bare card remains saved (no data loss)
