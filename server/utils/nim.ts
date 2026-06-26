// NVIDIA NIM client — OpenAI-compatible chat completions.
// Replaces the previous GLM/Zhipu provider. Model is env-configurable
// (default: Moonshot Kimi K2 hosted on NIM).

export interface NIMMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

// Resolve NIM config from Nuxt's runtime config inside Nitro, falling back to
// raw env vars when this module runs outside Nuxt — i.e. in the standalone
// Temporal worker process, where `useRuntimeConfig` is undefined.
function nimConfig() {
  try {
    const c = useRuntimeConfig()
    return { base: c.nvidiaNimBase as string, apiKey: c.nvidiaNimApiKey as string, model: c.nvidiaNimModel as string }
  } catch {
    return {
      base: process.env.NVIDIA_NIM_BASE || 'https://integrate.api.nvidia.com/v1',
      apiKey: process.env.NVIDIA_NIM_API_KEY || '',
      model: process.env.NVIDIA_NIM_MODEL || 'moonshotai/kimi-k2.6'
    }
  }
}

export async function callNIM(messages: NIMMessage[], maxTokens = 500): Promise<string> {
  const { base, apiKey, model } = nimConfig()

  if (!apiKey) throw new Error('NVIDIA_NIM_API_KEY not configured')

  const res = await fetch(`${base}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages,
      max_tokens: maxTokens,
      temperature: 0.4,
    }),
  })

  if (!res.ok) {
    const text = await res.text()
    throw new Error(`NIM API error ${res.status}: ${text}`)
  }

  const data = await res.json() as { choices: Array<{ message: { content: string } }> }
  return data.choices[0]?.message?.content ?? ''
}

export interface EnrichInput {
  url?: string | null
  title?: string | null
  text?: string | null
  type: string
}

export interface Enriched {
  title: string
  tags: string[]
  summary: string
}

export async function enrichCard(content: EnrichInput): Promise<Enriched> {
  // No model key (e.g. the credential-free demo) → local heuristic enrichment,
  // so the "AI enriches in the background" flow still visibly works.
  if (!nimConfig().apiKey) return heuristicEnrich(content)

  const prompt = `You are a knowledge card enricher. Given content, extract a clean title, 3-5 relevant tags, and a 1-sentence summary.
Respond ONLY as JSON: {"title": "...", "tags": ["...", "..."], "summary": "..."}

Content type: ${content.type}
URL: ${content.url ?? 'none'}
Title hint: ${content.title ?? 'none'}
Text: ${content.text?.slice(0, 800) ?? 'none'}`

  try {
    const raw = await callNIM([{ role: 'user', content: prompt }], 300)
    const match = raw.match(/\{[\s\S]*\}/)
    if (match) {
      const parsed = JSON.parse(match[0]) as Partial<Enriched>
      if (parsed.title) return { title: parsed.title, tags: parsed.tags ?? [], summary: parsed.summary ?? '' }
    }
  }
  catch {}
  return heuristicEnrich(content)
}

const STOPWORDS = new Set('the a an and or but of to in on for with at by from as is are was be this that it its your you i we our http https www com html htm php'.split(' '))

/** Deterministic, dependency-free enrichment: a title from the source and tags
 *  from keyword frequency. Good enough to make the demo feel alive. */
export function heuristicEnrich(content: EnrichInput): Enriched {
  const text = (content.text ?? '').trim()

  let title = content.title?.trim() || ''
  if (!title && content.url) {
    try {
      const u = new URL(content.url)
      const slug = u.pathname.split('/').filter(Boolean).pop() ?? u.hostname
      title = decodeURIComponent(slug).replace(/[-_]+/g, ' ').replace(/\.\w+$/, '').trim()
      title = title ? title.replace(/\b\w/g, c => c.toUpperCase()) : u.hostname.replace('www.', '')
    }
    catch { title = content.url }
  }
  if (!title && text) title = text.split(/[.!?\n]/)[0]!.slice(0, 80).trim()
  if (!title) title = 'Untitled'

  const freq = new Map<string, number>()
  for (const w of `${title} ${text}`.toLowerCase().match(/[a-z][a-z'-]{2,}/g) ?? []) {
    if (STOPWORDS.has(w)) continue
    freq.set(w, (freq.get(w) ?? 0) + 1)
  }
  const tags = [...freq.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([w]) => w)
  if (content.type && content.type !== 'article' && content.type !== 'note' && !tags.includes(content.type)) {
    tags.unshift(content.type)
  }

  const summary = text ? text.slice(0, 160) + (text.length > 160 ? '…' : '') : ''
  return { title, tags: tags.slice(0, 5), summary }
}
