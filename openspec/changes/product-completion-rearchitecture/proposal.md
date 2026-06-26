## Why

The current product needs to transition from its initial proof-of-concept phase to a polished, production-ready PWA ("Product Hunt ready"). We need to move away from standard UI library defaults (Tailwind + Nuxt UI) to a highly customized, performant design system using **UnoCSS** and **CVA**. 

To handle complex, timeline-based UI animations without excessive re-rendering, we need to integrate **GSAP** driven by **XState** state machines. 

On the backend, to ensure all variants of the application (Next.js, Laravel, Nuxt) can share and sync data seamlessly in real-time, we are migrating the database layer from Supabase to **SurrealDB Cloud**. Finally, we must ensure all basic CRUD operations, authentication, data visualization (using `three.js` or `d3`), and our Temporal.io background enrichment workflows are fully wired up and functional.

## What Changes

- **Design System Migration**: Remove `@nuxt/ui` and `tailwindcss`. Install and configure `unocss` and use `class-variance-authority` (CVA) for component variants.
- **Frontend State & Animations**: Use `xstate` to model the complex "step-based timeline" states (like saving a card, loading, transitioning). Use `gsap` to execute the actual DOM animations triggered by XState transitions, avoiding Vue reactivity overhead for animations.
- **Database Migration**: Remove Supabase dependencies and auth. Implement SurrealDB Cloud client for data storage and authentication.
- **Temporal Completion**: Finalize the Temporal.io worker and workflow implementation so background AI enrichment fully works with SurrealDB.
- **PWA & Visualization**: Add `@vite-pwa/nuxt` to make the app installable. Wire up the "own documents" visualization graph using `d3-force` or `three.js`.

## Capabilities
- `unocss-design-system`: A fully bespoke, high-performance styling engine.
- `gsap-xstate-timeline`: Butter-smooth, state-machine-driven animations.
- `surreal-cloud-sync`: Real-time, multi-model data sync across all client variants.
- `native-pwa`: Installable, native-feeling progressive web app.

## Impact
- **Removed deps**: `@nuxt/ui`, `tailwindcss`, `@nuxtjs/supabase`, `@supabase/supabase-js`.
- **Added deps**: `@unocss/nuxt`, `@vite-pwa/nuxt`.
- **Architecture**: The entire data access layer moves to SurrealDB. The styling layer moves to UnoCSS. UI state management moves to XState.
