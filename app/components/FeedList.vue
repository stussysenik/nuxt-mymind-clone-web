<template>
  <!-- `.pico` opts these semantic views into Pico's typographic baseline; the
       grid/row layout is hand-authored below and reflows via container queries. -->
  <div
    class="pico feed-list"
    data-theme="light"
  >
    <section
      v-for="group in groups"
      :key="group.type"
      class="feed-group"
    >
      <header class="feed-group__head">
        <UIcon
          :name="cardTypeIcon(group.type)"
          class="w-4 h-4"
          :style="{ color: typeAccent(group.type) }"
        />
        <h2>{{ labelFor(group.type) }}</h2>
        <span class="feed-group__count">{{ group.cards.length }}</span>
      </header>

      <ul class="feed-rows">
        <li
          v-for="card in group.cards"
          :key="card.id"
          class="feed-row"
          :style="{ '--row-accent': typeAccent(group.type) }"
          @click="emit('open', card)"
        >
          <!-- Asset: real thumbnail when present, else a type-tinted glyph tile.
               Guarantees every row reads as a populated, correct asset. -->
          <div class="feed-row__thumb">
            <img
              v-if="card.image_url"
              :src="card.image_url"
              :alt="card.title ?? ''"
              loading="lazy"
            >
            <UIcon
              v-else
              :name="cardTypeIcon(group.type)"
              class="w-4 h-4"
            />
          </div>

          <div class="feed-row__main">
            <p class="feed-row__title">
              {{ card.title || card.content || card.url || 'Untitled' }}
            </p>
            <p
              v-if="card.content && card.title"
              class="feed-row__excerpt"
            >
              {{ card.content }}
            </p>
          </div>

          <div class="feed-row__meta">
            <span
              v-if="domain(card.url)"
              class="feed-row__domain"
            >{{ domain(card.url) }}</span>
            <span class="feed-row__date">{{ shortDate(card.created_at) }}</span>
          </div>

          <div
            v-if="card.tags.length"
            class="feed-row__tags"
          >
            <span
              v-for="tag in card.tags.slice(0, 3)"
              :key="tag"
              class="feed-row__tag"
            >{{ tag }}</span>
          </div>

          <button
            class="feed-row__del"
            aria-label="Delete card"
            @click.stop="emit('delete', card.id)"
          >
            <UIcon
              name="i-ph-trash-light"
              class="w-3.5 h-3.5"
            />
          </button>
        </li>
      </ul>
    </section>
  </div>
</template>

<script setup lang="ts">
import type { Card, CardType } from '~/types'
import { cardTypeIcon, cardTypeMeta } from '~/design/tokens'

defineProps<{ groups: { type: CardType, cards: Card[] }[] }>()
const emit = defineEmits<{ open: [card: Card], delete: [id: string] }>()

const LABELS: Record<CardType, string> = {
  article: 'Articles', image: 'Images', note: 'Notes', product: 'Products',
  book: 'Books', video: 'Videos', social: 'Social', movie: 'Movies', audio: 'Audio'
}
const labelFor = (t: CardType) => LABELS[t] ?? t
const typeAccent = (t: CardType) => cardTypeMeta[t]?.accent ?? 'var(--color-muted)'

function domain(url: string | null): string {
  if (!url) return ''
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return ''
  }
}

function shortDate(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}
</script>

<style scoped>
.feed-list {
  /* Query container: rows respond to the LIST's width, not the viewport, so the
     same component stays correct in a split-pane or sidebar. */
  container-type: inline-size;
  display: flex;
  flex-direction: column;
  gap: 1.75rem;
}

.feed-group__head {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding-bottom: 0.4rem;
  margin-bottom: 0.5rem;
  border-bottom: 2px solid var(--color-line);
}
.feed-group__head h2 {
  margin: 0;
  font-size: 0.8rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--color-ink);
}
.feed-group__count {
  font-size: 0.7rem;
  line-height: 1;
  padding: 0.15rem 0.4rem;
  color: var(--color-paper);
  background: var(--color-ink);
}

.feed-rows { list-style: none; margin: 0; padding: 0; }

.feed-row {
  display: grid;
  /* Mobile-first single column; container queries promote columns as width allows. */
  grid-template-columns: auto 1fr auto;
  grid-template-areas: "thumb main del";
  align-items: center;
  gap: 0.75rem;
  padding: 0.5rem;
  border-bottom: 1px solid color-mix(in oklab, var(--color-line) 22%, transparent);
  border-left: 3px solid transparent;
  cursor: pointer;
  transition: background-color 120ms ease, border-left-color 120ms ease;
}
.feed-row:hover {
  background: var(--color-surface-2);
  border-left-color: var(--row-accent);
}

.feed-row__thumb {
  grid-area: thumb;
  display: grid;
  place-items: center;
  width: 2.25rem;
  height: 2.25rem;
  overflow: hidden;
  background: var(--color-surface-2);
  border: 2px solid var(--color-line);
  color: var(--color-muted);
}
.feed-row__thumb img { width: 100%; height: 100%; object-fit: cover; }

.feed-row__main { grid-area: main; min-width: 0; }
.feed-row__title {
  margin: 0;
  font-size: 0.8rem;
  font-weight: 500;
  color: var(--color-ink);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.feed-row__excerpt {
  margin: 0.1rem 0 0;
  font-size: 0.72rem;
  color: var(--color-muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* meta + tags are progressive: hidden on narrow containers, revealed as columns
   are earned. They never wrap or push the title around. */
.feed-row__meta, .feed-row__tags { display: none; }
.feed-row__meta {
  grid-area: meta;
  flex-direction: column;
  align-items: flex-end;
  font-size: 0.68rem;
  color: var(--color-faint);
  white-space: nowrap;
}
.feed-row__domain { color: var(--color-muted); }
.feed-row__tags { grid-area: tags; gap: 0.25rem; }
.feed-row__tag {
  font-size: 0.62rem;
  padding: 0.05rem 0.3rem;
  color: var(--color-muted);
  background: var(--color-surface-2);
  border: 1px solid color-mix(in oklab, var(--color-line) 30%, transparent);
  white-space: nowrap;
}

.feed-row__del {
  grid-area: del;
  display: grid;
  place-items: center;
  padding: 0.3rem;
  color: var(--color-muted);
  background: transparent;
  border: 2px solid transparent;
  opacity: 0;
  transition: opacity 120ms ease, color 120ms ease, border-color 120ms ease;
}
.feed-row:hover .feed-row__del { opacity: 1; }
.feed-row__del:hover { color: var(--color-paper); background: var(--color-accent); border-color: var(--color-line); }

/* ── Container-query promotion ladder ──────────────────────────────────────
   Each step adds a column to the row grid as the list gets wider. */
@container (min-width: 34rem) {
  .feed-row {
    grid-template-columns: auto 1fr auto auto;
    grid-template-areas: "thumb main meta del";
  }
  .feed-row__meta { display: flex; }
}
@container (min-width: 52rem) {
  .feed-row {
    grid-template-columns: auto minmax(0, 1.6fr) minmax(0, 1fr) auto auto;
    grid-template-areas: "thumb main tags meta del";
  }
  .feed-row__tags { display: flex; }
}
</style>
