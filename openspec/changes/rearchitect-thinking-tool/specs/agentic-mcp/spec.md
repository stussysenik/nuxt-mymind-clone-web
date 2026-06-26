## ADDED Requirements

### Requirement: MCP server exposes the knowledge base
The system SHALL provide an MCP server that exposes tools for external AI clients to search, read, create, and relate cards in the knowledge base.

#### Scenario: External client searches the mind
- **WHEN** an MCP-capable AI client connects and calls the search tool
- **THEN** it receives semantically ranked cards from the user's SurrealDB knowledge base

#### Scenario: External client writes a card
- **WHEN** an authorized MCP client calls the create-card tool
- **THEN** a card is saved through the same enrichment+embedding pipeline as the in-app save path

### Requirement: Agent workflows over the knowledge base
The system SHALL offer agent workflows that operate on the user's cards — at minimum "expand/research" (generate related cards) and "auto-link" (propose semantic relationships).

#### Scenario: Expand a card
- **WHEN** the user runs the research/expand agent on a card
- **THEN** the agent proposes related new cards grounded in the card's content via NIM, which the user can accept

#### Scenario: Auto-link suggestions
- **WHEN** the auto-link agent runs
- **THEN** it proposes `related` edges between semantically close cards for the user to confirm, rather than silently mutating the graph

### Requirement: Agent and MCP actions respect ownership and authorization
The system SHALL require authorization for MCP/agent mutations and SHALL scope all access to the owner's data.

#### Scenario: Unauthorized MCP mutation blocked
- **WHEN** an MCP client without valid credentials attempts a write
- **THEN** the action is rejected and no data is modified
