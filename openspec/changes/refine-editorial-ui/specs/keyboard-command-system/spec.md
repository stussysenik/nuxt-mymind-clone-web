## ADDED Requirements

### Requirement: Full keyboard operability
The system SHALL allow a user to reach and trigger every primary action and view from the keyboard, without requiring a pointer.

#### Scenario: Navigate all views by keyboard
- **WHEN** the user is anywhere in the app and uses the documented navigation shortcuts
- **THEN** they can move between all primary views (Everything, Spaces, Serendipity, Graph, Archive, Trash) without a pointer

#### Scenario: Trigger actions by keyboard
- **WHEN** the user invokes the command palette and selects an action
- **THEN** the action runs identically to its pointer-driven equivalent

### Requirement: Universal Escape dismissal
The system SHALL treat `Esc` as a universal dismissal that closes the topmost dismissible layer, exactly one layer per press.

#### Scenario: Escape closes the topmost layer first
- **WHEN** multiple dismissible layers are open (e.g. a modal over the command palette) and the user presses `Esc`
- **THEN** only the topmost layer closes, and a subsequent `Esc` closes the next one down

#### Scenario: Escape clears transient state
- **WHEN** no overlay is open but a search query or selection is active and the user presses `Esc`
- **THEN** that transient state is cleared (search returns to the default feed / selection is dropped)

### Requirement: Non-contested shortcut scheme
The shortcut scheme SHALL avoid reserved browser/OS combinations and SHALL be documented and discoverable.

#### Scenario: No browser-reserved combinations are overridden
- **WHEN** the user presses a browser/OS-reserved combination (e.g. `Cmd+T`, `Cmd+W`, `Cmd+1`–`Cmd+9`, `Cmd+0`, browser find/zoom)
- **THEN** the app does not intercept it and the browser behaves normally

#### Scenario: Shortcuts are discoverable
- **WHEN** the user opens the shortcut help (`?`) or the command palette (`Cmd+K`)
- **THEN** the available shortcuts and their keys are listed from a single registry

#### Scenario: Typing is not hijacked
- **WHEN** focus is in a text input, textarea, or contenteditable element
- **THEN** single-key and chord shortcuts are suppressed (except `Esc`) so the user can type normally

### Requirement: Command palette as headless spine
The system SHALL provide a `Cmd+K` command palette that exposes user actions and a developer-only section, with the app's actions defined independently of any rendered button.

#### Scenario: Palette opens and runs actions
- **WHEN** the user presses `Cmd+K`
- **THEN** the palette opens, lists actions from the registry, supports arrow-key navigation and `Enter` to run, and `Esc` to close

#### Scenario: Dev-only affordances are gated
- **WHEN** the app runs in a production build
- **THEN** developer-only commands (e.g. engine switcher, debug toggles) are not present in the palette

#### Scenario: Actions exist without buttons
- **WHEN** an action is registered in the keymap/command registry
- **THEN** it is invocable via the palette and/or its shortcut even if no on-screen button renders it

### Requirement: Visible keyboard hints
The system SHALL surface keyboard hints inline so the available keys for a control are discoverable without memorization.

#### Scenario: Controls show their key hint
- **WHEN** a control or palette row has an associated shortcut
- **THEN** its key is shown as a `kbd`-styled hint (in the palette row, tooltip, or help sheet) drawn from the same registry that binds the key

#### Scenario: Hints reflect the active platform modifier
- **WHEN** a hint includes a platform modifier
- **THEN** it renders the correct symbol for the user's platform (e.g. `⌘` on macOS, `Ctrl` elsewhere)
