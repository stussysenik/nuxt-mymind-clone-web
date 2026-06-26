## ADDED Requirements

### Requirement: Single-owner identity replaces demo-user
The system SHALL resolve the acting user server-side from a verified identity, and SHALL NOT hardcode `demo-user` in any handler.

#### Scenario: Owner-scoped reads and writes
- **WHEN** any `server/api` handler reads or writes cards/spaces
- **THEN** it scopes the operation to the resolved owner identity rather than a literal `demo-user`

#### Scenario: No hardcoded user remains
- **WHEN** the codebase is searched for `demo-user`
- **THEN** no occurrence remains in server handlers

### Requirement: Personal-first auth, multi-user-ready
The system SHALL gate ownership behind a single-owner credential while keeping the identity-resolution seam open to future multi-user support.

#### Scenario: Unlock as owner
- **WHEN** the owner authenticates
- **THEN** a verifiable session/token is established and used to resolve identity on subsequent requests

#### Scenario: Unauthenticated mutation blocked
- **WHEN** an unauthenticated request attempts to create, update, or delete a card
- **THEN** the request is rejected with `401`
