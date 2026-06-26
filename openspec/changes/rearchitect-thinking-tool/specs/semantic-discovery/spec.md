## ADDED Requirements

### Requirement: Semantic search over embeddings
The system SHALL provide vector search that ranks cards by embedding similarity to a query, using the Surreal HNSW index, with keyword full-text search as a fallback.

#### Scenario: Meaning-based results
- **WHEN** the user searches a phrase whose meaning matches a card that shares no exact keywords
- **THEN** that card appears in the ranked results via vector similarity

#### Scenario: Keyword fallback
- **WHEN** a query targets an exact term or the relevant cards have no embedding yet
- **THEN** full-text keyword search still returns matches

### Requirement: Find similar
The system SHALL let a user request cards similar to a given card via top-k nearest neighbors over embeddings.

#### Scenario: Similar to this card
- **WHEN** the user invokes "find similar" on a card
- **THEN** the system returns its k nearest neighbors by cosine similarity, excluding the card itself

### Requirement: Semantic knowledge graph
The system SHALL build graph edges from embedding similarity (thresholded kNN) and explicit `RELATE` links, replacing tag-overlap-only edges.

#### Scenario: Edges reflect meaning
- **WHEN** the graph is loaded
- **THEN** edges connect semantically related cards (cosine ≥ threshold) and persisted manual/tag relations, not merely shared-tag co-occurrence

#### Scenario: Sparse graph
- **WHEN** the corpus grows
- **THEN** edges remain bounded to O(k·n) via the similarity threshold so the graph stays navigable

### Requirement: Chat with your mind (RAG)
The system SHALL answer natural-language questions grounded in the user's cards by retrieving top-k relevant cards and prompting NIM with them.

#### Scenario: Grounded answer
- **WHEN** the user asks a question about their saved knowledge
- **THEN** the system retrieves the most relevant cards by vector search and returns a NIM answer that cites/links those cards
