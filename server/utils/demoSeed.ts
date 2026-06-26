import type { Card, CardType } from '~/types'

// ─────────────────────────────────────────────────────────────────────────
// Demo seed — the credential-free dataset.
//
// When SurrealDB/Supabase creds are absent (e.g. the public portfolio deploy),
// the card repository serves this instead of an empty database. Tags overlap
// deliberately so the knowledge graph forms real clusters and the tag-derived
// Spaces have substance. Images use picsum (deterministic seeds) so they always
// load without an asset pipeline.
// ─────────────────────────────────────────────────────────────────────────

interface Seed {
  type: CardType
  title: string
  content?: string
  url?: string
  img?: string // picsum seed → real photo, always available
  tags: string[]
}

const SEEDS: Seed[] = [
  {
    type: 'article', title: 'The Xerox Alto and the birth of the GUI',
    content: 'How a research machine at PARC in 1973 quietly defined every interface that followed — overlapping windows, the mouse, WYSIWYG.',
    url: 'https://example.com/xerox-alto', img: 'alto',
    tags: ['design', 'history', 'computing', 'interfaces']
  },
  {
    type: 'note', title: 'On keeping a commonplace book',
    content: 'A second mind is not storage, it is a surface for thinking. Capture without friction; let structure emerge from links, not folders.',
    tags: ['thinking', 'productivity', 'philosophy', 'writing']
  },
  {
    type: 'image', title: 'Brutalist concrete stairwell',
    content: 'Béton brut — raw concrete, hard light, no ornament.',
    img: 'brutal', tags: ['architecture', 'design', 'photography', 'brutalism']
  },
  {
    type: 'book', title: 'The Design of Everyday Things — Don Norman',
    content: 'Affordances, signifiers, feedback, and the psychopathology of doors. The canonical text on human-centred design.',
    url: 'https://example.com/doet', img: 'doet',
    tags: ['design', 'books', 'psychology', 'usability']
  },
  {
    type: 'video', title: 'Bret Victor — Inventing on Principle',
    content: 'Immediate connection between what you make and what you see. A talk that reframed how a generation thinks about tools.',
    url: 'https://youtube.com/watch?v=demo', img: 'bret',
    tags: ['computing', 'design', 'tools', 'talks']
  },
  {
    type: 'product', title: 'Braun T3 pocket radio (1958)',
    content: 'Dieter Rams. The object Apple would later quote almost verbatim. Less, but better.',
    url: 'https://amazon.com/demo', img: 'braun',
    tags: ['design', 'product', 'minimalism', 'history']
  },
  {
    type: 'social', title: '"Typography is the craft of endowing human language with a durable visual form."',
    content: 'Robert Bringhurst, still the line every type nerd quotes.',
    url: 'https://x.com/demo/status/1', tags: ['typography', 'design', 'writing']
  },
  {
    type: 'note', title: 'Spaced repetition cheat-sheet',
    content: 'Recall beats review. Difficulty desirable. Interval grows with each success. The forgetting curve is a feature, not a bug.',
    tags: ['learning', 'productivity', 'memory', 'thinking']
  },
  {
    type: 'image', title: 'Saturn from Cassini',
    img: 'saturn', content: 'Backlit rings, the planet a thin crescent. The pale blue dot is in there somewhere.',
    tags: ['space', 'photography', 'science', 'awe']
  },
  {
    type: 'article', title: 'Why monospace fonts feel honest',
    content: 'Fixed advance width, terminal heritage, the look of unedited thought. A short defence of the typewriter grid.',
    url: 'https://example.com/monospace', img: 'mono',
    tags: ['typography', 'design', 'computing', 'writing']
  },
  {
    type: 'movie', title: 'Blade Runner 2049',
    content: 'Villeneuve + Deakins. Fog, monoliths, and the most committed colour grading of the decade.',
    url: 'https://example.com/br2049', img: 'blade',
    tags: ['film', 'photography', 'design', 'sci-fi']
  },
  {
    type: 'audio', title: 'Brian Eno — Music for Airports',
    content: 'Ambient as a verb. Music as tint for a space rather than a thing you watch.',
    url: 'https://spotify.com/demo', tags: ['music', 'ambient', 'focus', 'art']
  },
  {
    type: 'note', title: 'Inbox-zero is a trap',
    content: 'Optimising the container is not the same as doing the work. Capture fast, process in batches, protect the maker schedule.',
    tags: ['productivity', 'thinking', 'work']
  },
  {
    type: 'article', title: 'The Memex, 1945',
    content: 'Vannevar Bush imagined associative trails through microfilm — hypertext before the word existed. As We May Think.',
    url: 'https://example.com/memex', img: 'memex',
    tags: ['computing', 'history', 'thinking', 'interfaces']
  },
  {
    type: 'image', title: 'Fog over a pine ridge',
    img: 'pines', content: 'Cold morning, layered greys, the forest dissolving into the sky.',
    tags: ['nature', 'photography', 'awe', 'calm']
  },
  {
    type: 'book', title: 'Thinking, Fast and Slow — Kahneman',
    content: 'System 1 and System 2. Anchoring, availability, loss aversion — the field guide to your own biases.',
    url: 'https://example.com/tfas', img: 'kahneman',
    tags: ['books', 'psychology', 'thinking', 'science']
  },
  {
    type: 'product', title: 'Aeropress',
    content: 'Plastic, cheap, nearly unbreakable, and it makes a better cup than machines costing 50×. Engineering as taste.',
    url: 'https://amazon.com/demo2', img: 'aeropress',
    tags: ['coffee', 'product', 'minimalism', 'everyday']
  },
  {
    type: 'note', title: 'Coffee ratio I keep forgetting',
    content: '1:16 for filter — 15g coffee, 240g water, 96°C, 2:30 total. Bloom 30s. Write it down so the morning brain doesn’t have to.',
    tags: ['coffee', 'everyday', 'reference']
  },
  {
    type: 'article', title: 'Notion, Obsidian, and the tools-for-thought renaissance',
    content: 'Bidirectional links, local-first data, graph views. The decade rediscovers the wiki and calls it a second brain.',
    url: 'https://example.com/tools-for-thought', img: 'tft',
    tags: ['tools', 'thinking', 'productivity', 'computing']
  },
  {
    type: 'video', title: 'Mac OS System 1 boot, 1984',
    content: 'The happy Mac, the bomb dialog, pixel-perfect Chicago. Where the desktop metaphor became a product.',
    url: 'https://youtube.com/watch?v=demo2', img: 'system1',
    tags: ['computing', 'history', 'design', 'interfaces']
  },
  {
    type: 'social', title: '"Real artists ship."',
    content: 'Steve Jobs, internally, 1983. Still the most quoted three words in software.',
    url: 'https://x.com/demo/status/2', tags: ['work', 'product', 'philosophy']
  },
  {
    type: 'image', title: 'Risograph gradient study',
    img: 'riso', content: 'Fluoro pink over blue, visible misregistration. The charm is the error.',
    tags: ['design', 'print', 'photography', 'colour']
  },
  {
    type: 'book', title: 'The Timeless Way of Building — Alexander',
    content: 'Pattern languages, the quality without a name. Architecture that taught software how to think in patterns.',
    url: 'https://example.com/timeless', img: 'alexander',
    tags: ['architecture', 'books', 'design', 'patterns']
  },
  {
    type: 'note', title: 'Weekly review questions',
    content: 'What did I learn? What did I avoid? What deserves a second look? Resurfacing beats archiving.',
    tags: ['productivity', 'thinking', 'writing', 'work']
  },
  {
    type: 'article', title: 'Local-first software',
    content: 'Seven ideals for software that keeps your data on your device and still syncs. Ink & Switch’s manifesto.',
    url: 'https://example.com/local-first', img: 'localfirst',
    tags: ['computing', 'tools', 'privacy', 'thinking']
  },
  {
    type: 'audio', title: 'Steve Reich — Music for 18 Musicians',
    content: 'Phasing, pulse, slow harmonic breathing. Minimalism you can get lost inside.',
    url: 'https://spotify.com/demo2', tags: ['music', 'minimalism', 'focus', 'art']
  },
  {
    type: 'movie', title: '2001: A Space Odyssey',
    content: 'Kubrick. The match cut from bone to satellite is still the boldest edit in cinema.',
    url: 'https://example.com/2001', img: 'odyssey',
    tags: ['film', 'space', 'sci-fi', 'design']
  },
  {
    type: 'product', title: 'Field Notes memo book',
    content: 'Three to a pack, fits a back pocket. The analogue capture device that survives every digital workflow.',
    url: 'https://amazon.com/demo3', img: 'fieldnotes',
    tags: ['product', 'writing', 'everyday', 'minimalism']
  }
]

/** Build the full Card[] with staggered timestamps and stable ids. */
export function buildDemoCards(): Card[] {
  const base = Date.UTC(2026, 5, 20, 9, 0, 0) // fixed → deterministic ordering
  return SEEDS.map((s, i) => {
    const ts = new Date(base + i * 47 * 60_000).toISOString() // ~47min apart
    return {
      id: `demo-${String(i + 1).padStart(2, '0')}`,
      user_id: 'demo-user',
      type: s.type,
      title: s.title,
      content: s.content ?? null,
      url: s.url ?? null,
      image_url: s.img ? `https://picsum.photos/seed/mm-${s.img}/640/${420 + (i % 5) * 60}` : null,
      tags: s.tags,
      metadata: { source: 'demo' },
      created_at: ts,
      updated_at: ts,
      deleted_at: null,
      archived_at: null
    }
  })
}
