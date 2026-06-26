export type CardType = 'article' | 'image' | 'note' | 'product' | 'book' | 'video' | 'social' | 'movie' | 'audio'

export interface Card {
  id: string
  user_id: string
  type: CardType
  title: string | null
  content: string | null
  url: string | null
  image_url: string | null
  tags: string[]
  metadata: Record<string, unknown>
  created_at: string
  updated_at: string
  deleted_at: string | null
  archived_at: string | null
}

export interface Space {
  id: string
  user_id: string
  name: string
  query: string | null
  is_smart: boolean
  created_at: string
}

export interface SaveCardRequest {
  url?: string
  text?: string
  image_url?: string
  title?: string
  type?: CardType
  source?: 'web' | 'extension' | 'mobile' | 'api'
}

export interface SaveCardResponse {
  id: string
  status: 'saved' | 'enriching'
}

export interface SearchResult {
  cards: Card[]
  total: number
}
