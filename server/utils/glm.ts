export interface GLMMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

export async function callGLM(messages: GLMMessage[], maxTokens = 500): Promise<string> {
  const config = useRuntimeConfig()
  const endpoint = config.glmEndpoint
  const apiKey = config.glmApiKey

  if (!apiKey) throw new Error('GLM_API_KEY not configured')

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'glm-4-flash',
      messages,
      max_tokens: maxTokens,
    }),
  })

  if (!res.ok) {
    const text = await res.text()
    throw new Error(`GLM API error ${res.status}: ${text}`)
  }

  const data = await res.json() as { choices: Array<{ message: { content: string } }> }
  return data.choices[0]?.message?.content ?? ''
}

export async function enrichCard(content: {
  url?: string | null
  title?: string | null
  text?: string | null
  type: string
}): Promise<{ title: string; tags: string[]; summary: string }> {
  const prompt = `You are a knowledge card enricher. Given content, extract a clean title, 3-5 relevant tags, and a 1-sentence summary.
Respond ONLY as JSON: {"title": "...", "tags": ["...", "..."], "summary": "..."}

Content type: ${content.type}
URL: ${content.url ?? 'none'}
Title hint: ${content.title ?? 'none'}
Text: ${content.text?.slice(0, 800) ?? 'none'}`

  const raw = await callGLM([{ role: 'user', content: prompt }], 300)

  try {
    const match = raw.match(/\{[\s\S]*\}/)
    if (match) return JSON.parse(match[0])
  }
  catch {}

  return {
    title: content.title ?? content.url ?? 'Untitled',
    tags: [],
    summary: '',
  }
}
