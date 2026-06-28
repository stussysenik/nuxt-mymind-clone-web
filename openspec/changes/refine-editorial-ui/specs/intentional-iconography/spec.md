## ADDED Requirements

### Requirement: Phosphor Light is the single icon system
The system SHALL render all icons from the Phosphor Light weight, replacing Lucide, so the entire interface shares one consistent stroke.

#### Scenario: No Lucide icons remain
- **WHEN** the app builds and renders any view
- **THEN** no `i-lucide-*` icon is referenced and every glyph resolves to a Phosphor Light (`i-ph-*-light`) icon

#### Scenario: Consistent weight everywhere
- **WHEN** icons appear together (nav, save bar, card badges, buttons, empty states)
- **THEN** they all use the same Light weight, with no mixed-weight glyphs

### Requirement: Centralized icon source of truth
Icon names SHALL be defined in the shared token/recipe layer, and components SHALL reference those rather than embedding raw icon-name literals.

#### Scenario: Changing an icon updates all usages
- **WHEN** a card type's icon is changed in the central icon map
- **THEN** every place that renders that type's icon updates without per-component edits

### Requirement: Documented Rams-grade icon philosophy
The system SHALL document an icon philosophy expressing intentional, honest representation ("less, but better"), and icon choices SHALL follow it.

#### Scenario: Philosophy is recorded
- **WHEN** a developer inspects the icon token definitions
- **THEN** a documented philosophy is present (single weight; each glyph is the most honest/conventional representation of its function; paired actions use paired glyphs; no purely decorative icons)

#### Scenario: Function-honest mapping
- **WHEN** an icon represents an action or card type
- **THEN** the chosen glyph conventionally and unambiguously denotes that function rather than a decorative or clever metaphor
