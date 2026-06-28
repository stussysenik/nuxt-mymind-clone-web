// Lightweight Open Graph scraper — fetches a saved page and pulls the social
// preview metadata (image / title / description). No DOM library: a saved card
// only needs a thumbnail and a title, so a bounded HTML fetch + meta-tag parse
// is the honest, dependency-free amount of work. Always fails soft (returns
// nulls) so a slow or hostile page can never break the save flow.

export interface ScrapedMeta {
  image: string | null
  title: string | null
  description: string | null
}

const EMPTY: ScrapedMeta = { image: null, title: null, description: null }

/** Parse every <meta> tag into an attribute bag (property/name → content). */
function parseMetaTags(html: string): Record<string, string>[] {
  const tags = html.match(/<meta\b[^>]*>/gi) ?? []
  return tags.map((tag) => {
    const attrs: Record<string, string> = {}
    for (const m of tag.matchAll(/([a-zA-Z:_-]+)\s*=\s*("([^"]*)"|'([^']*)')/g)) {
      attrs[m[1]!.toLowerCase()] = m[3] ?? m[4] ?? ''
    }
    return attrs
  })
}

/** First matching `content` across og:/twitter:/name keys, in priority order. */
function pick(tags: Record<string, string>[], keys: string[]): string | null {
  for (const key of keys) {
    const tag = tags.find(a => (a.property === key || a.name === key) && a.content)
    if (tag?.content) return tag.content.trim()
  }
  return null
}

export async function scrapeOpenGraph(url: string): Promise<ScrapedMeta> {
  try {
    const res = await fetch(url, {
      redirect: 'follow',
      headers: {
        // Some sites only emit OG tags for "real" browsers/crawlers.
        'User-Agent': 'Mozilla/5.0 (compatible; mymind-bot/1.0; +https://mymind.com)',
        'Accept': 'text/html,application/xhtml+xml',
      },
      signal: AbortSignal.timeout(6000),
    })
    if (!res.ok) return EMPTY
    if (!(res.headers.get('content-type') ?? '').includes('text/html')) return EMPTY

    // Cap the read — OG tags live in <head>; no need to parse a whole article.
    const html = (await res.text()).slice(0, 250_000)
    const tags = parseMetaTags(html)

    let image = pick(tags, ['og:image', 'og:image:url', 'og:image:secure_url', 'twitter:image', 'twitter:image:src'])
    // Resolve protocol-relative and root-relative image URLs against the page.
    if (image) {
      try { image = new URL(image, url).href } catch { image = null }
    }

    const title = pick(tags, ['og:title', 'twitter:title'])
      ?? html.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1]?.trim()
      ?? null
    const description = pick(tags, ['og:description', 'twitter:description', 'description'])

    return { image, title, description }
  } catch {
    return EMPTY
  }
}
