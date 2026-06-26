## ADDED Requirements

### Requirement: Carbon Vue is the component system
The system SHALL use Carbon Vue components for interactive UI, replacing `@nuxt/ui`, while retaining Tailwind for bespoke layout (masonry, graph).

#### Scenario: Nuxt UI removed
- **WHEN** the app builds
- **THEN** no `@nuxt/ui` component (`UApp`/`UButton`/`UDropdownMenu`/`UIcon`) is rendered and Carbon components provide the equivalents

#### Scenario: Customization preserved
- **WHEN** a bespoke surface (masonry grid, graph overlay) is styled
- **THEN** Tailwind utilities still apply and coexist with Carbon styles without conflict

### Requirement: Xerox / early-computing design language
The system SHALL express a Xerox-PARC / early-computing-age desktop aesthetic through a documented set of design tokens (type, color, spacing, borders, motion) applied consistently.

#### Scenario: Tokens drive the look
- **WHEN** a component is themed
- **THEN** it consumes the shared Xerox-era tokens rather than ad-hoc values, and motion follows the XState/RxJS/GSAP step-function feel

### Requirement: Installable, native-feeling PWA
The system SHALL be installable as a PWA with a web app manifest, a service worker providing an offline app shell, and native-feeling interactions.

#### Scenario: Installable
- **WHEN** the app is loaded in a supporting browser
- **THEN** it offers installation, runs standalone (no browser chrome), and shows the configured name/icons

#### Scenario: Offline shell
- **WHEN** the network is unavailable
- **THEN** the previously cached app shell loads and the UI degrades gracefully rather than failing blank
