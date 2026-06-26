## ADDED Requirements

### Requirement: Lossless portable export
The system SHALL export the user's mind as portable files they own: one Markdown file per card with YAML front-matter for metadata, plus the original asset blobs.

#### Scenario: Markdown + assets bundle
- **WHEN** the user exports their mind
- **THEN** they receive a bundle where each card is a Markdown file (front-matter: id, type, tags, url, timestamps) and every referenced image/asset is included

#### Scenario: Round-trip fidelity
- **WHEN** an exported bundle is re-imported
- **THEN** cards, tags, relationships, and assets are reconstructed without loss

### Requirement: Board / catalog exports
The system SHALL support collection-level exports in the spirit of Pinterest boards and Capture One catalogs.

#### Scenario: Board export
- **WHEN** the user exports a space/board
- **THEN** they receive a self-contained collection (its cards, assets, and ordering) that can be shared or archived independently

### Requirement: Export is owner-controlled and complete
The system SHALL allow the owner to export everything at any time without server-side gatekeeping of their own data.

#### Scenario: Full export on demand
- **WHEN** the owner requests a full export
- **THEN** all non-deleted cards and their assets are included, and the operation does not silently cap or truncate results
