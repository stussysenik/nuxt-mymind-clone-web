## ADDED Requirements

### Requirement: Editorial centered measure
The feed and all primary data views SHALL render within a centered editorial measure of approximately 1100px with generous left/right gutters, sourced from a single shared definition rather than per-page literals.

#### Scenario: Wide viewport centers the column
- **WHEN** the app is viewed on a viewport wider than ~1100px
- **THEN** the content column is capped at the editorial measure and centered, with visible left/right gutter space on both sides

#### Scenario: Single source of truth for the measure
- **WHEN** the editorial measure or gutter value is changed in its shared definition (token/shell)
- **THEN** every primary view (grid, list, graph, archive, trash) updates together, with no page defining its own conflicting max-width

### Requirement: Four-column masonry cap
The masonry grid SHALL grow to at most four columns regardless of viewport width.

#### Scenario: Wide viewport stops at four columns
- **WHEN** the grid is rendered at a viewport that previously produced five or six columns
- **THEN** the grid shows at most four columns

#### Scenario: Narrow viewport still reflows down
- **WHEN** the viewport narrows
- **THEN** the grid reduces column count responsively (e.g. 4 → 3 → 2) via container queries without horizontal overflow

### Requirement: Shared chameleon frame across views
The same dataset rendered in different views SHALL share one editorial frame so switching views reads as re-rendering the same page.

#### Scenario: Switching view preserves the frame
- **WHEN** the user switches between grid and list (or navigates to graph/archive/trash)
- **THEN** the centered measure, gutters, and header/save-bar chrome remain consistent across the views
