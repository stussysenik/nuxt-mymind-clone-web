<script setup lang="ts">
useHead({
  meta: [{ name: 'viewport', content: 'width=device-width, initial-scale=1' }],
  link: [{ rel: 'icon', href: '/favicon.ico' }],
  htmlAttrs: { lang: 'en' },
})

const title = 'mymind — Nuxt'
const description = 'A privacy-first, AI-powered visual knowledge manager (Nuxt variant).'
useSeoMeta({ title, description, ogTitle: title, ogDescription: description })

// Global step-feedback badge state (singleton)
const { state, progress, activeSubStep, reset } = useStepFeedback()

// App-wide card detail: the modal is mounted once here (not per-page), so the
// feed and the ⌘K launcher open cards through the same global capability.
const { card: detailCard, close: closeDetail } = useCardDetail()
const { updateCard, archiveCard, deleteCard } = useCards()

async function onDetailUpdate(id: string, patch: { title?: string, tags?: string[], content?: string }) {
  await updateCard(id, patch)
}
async function onDetailArchive(id: string) {
  await archiveCard(id)
  closeDetail()
}
async function onDetailDelete(id: string) {
  await deleteCard(id)
  closeDetail()
}

// Headless command spine: register the app-wide shortcuts in one place. Every
// entry is also surfaced in the ⌘K palette and the `?` help sheet (one registry).
const { register } = useKeyboard()
const cmdkOpen = useState('cmdk-open', () => false)
const keyHelpOpen = useState('keyhelp-open', () => false)

// `g`-prefixed go-to chords keyed to each view's NAME — collision-free against
// the browser's reserved `Cmd+digit` tab switching (design D3).
const GO_TO = [
  { id: 'go-everything', keys: 'g e', label: 'Go to Everything', to: '/' },
  { id: 'go-spaces', keys: 'g s', label: 'Go to Spaces', to: '/spaces' },
  { id: 'go-serendipity', keys: 'g r', label: 'Go to Serendipity', to: '/serendipity' },
  { id: 'go-graph', keys: 'g g', label: 'Go to Graph', to: '/graph' },
  { id: 'go-archive', keys: 'g a', label: 'Go to Archive', to: '/archive' },
  { id: 'go-trash', keys: 'g t', label: 'Go to Trash', to: '/trash' }
]

register([
  ...GO_TO.map(g => ({ id: g.id, keys: g.keys, label: g.label, group: 'Navigate', run: () => { void navigateTo(g.to) } })),
  { id: 'open-palette', keys: 'mod+k', label: 'Open command palette', group: 'General', run: () => { cmdkOpen.value = !cmdkOpen.value } },
  { id: 'open-help', keys: '?', label: 'Keyboard shortcuts', group: 'General', run: () => { keyHelpOpen.value = true } }
])
</script>

<template>
  <UApp>
    <a href="#main" class="skip-link">Skip to content</a>
    <NuxtPage />
    <StepBadge
      :state="state"
      :progress="progress"
      :active-sub-step="activeSubStep"
      @dismiss="reset"
    />
    <CommandPalette />
    <CardDetailModal
      :card="detailCard"
      @close="closeDetail"
      @update="onDetailUpdate"
      @archive="onDetailArchive"
      @delete="onDetailDelete"
    />
    <KeyHelp />
  </UApp>
</template>
