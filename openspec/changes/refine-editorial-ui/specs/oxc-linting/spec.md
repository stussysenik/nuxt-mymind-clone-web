## ADDED Requirements

### Requirement: oxlint is the project linter
The project SHALL use oxlint (oxc) as its linter, and ESLint SHALL be removed.

#### Scenario: ESLint is gone
- **WHEN** the project's dependencies and config are inspected
- **THEN** `eslint` and `@nuxt/eslint` are absent and no ESLint config remains active

#### Scenario: Lint runs through oxlint
- **WHEN** the lint script is run
- **THEN** it invokes oxlint against the project and reports results

### Requirement: Linting and types gate clean
The project SHALL provide a combined check and the codebase SHALL pass it.

#### Scenario: Check passes
- **WHEN** the combined check (oxlint + typecheck) is run on the change
- **THEN** it exits zero with no errors

#### Scenario: Sensible severity configuration
- **WHEN** `.oxlintrc.json` is inspected
- **THEN** correctness/suspicious/perf categories are errors and dogmatic style/pedantic rules are off
