import {
  forceSimulation,
  forceManyBody,
  forceLink,
  forceCenter,
  forceCollide,
  type Simulation,
} from 'd3-force'

export interface GraphNode {
  id: string
  label: string
  type: string
  tags: string[]
  size: number
  x?: number
  y?: number
  vx?: number
  vy?: number
}

export interface GraphEdge {
  source: string | GraphNode
  target: string | GraphNode
  weight: number
}

export interface GraphData {
  nodes: GraphNode[]
  edges: GraphEdge[]
  stats: {
    total: number
    byType: Record<string, number>
    topTags: Array<{ tag: string; count: number }>
  }
}

export const TYPE_COLORS: Record<string, string> = {
  article: '#60a5fa',
  image: '#f472b6',
  note: '#fbbf24',
  product: '#34d399',
  book: '#a78bfa',
  video: '#fb7185',
  social: '#22d3ee',
  movie: '#f59e0b',
  audio: '#c084fc',
}

export function typeColor(type: string): string {
  return TYPE_COLORS[type] ?? '#9ca3af'
}

/**
 * Build graph data from the card list, entirely client-side. Nodes = cards,
 * edges = shared-tag co-occurrence (weight = shared tag count). This pure
 * transform was lifted from the old server `/api/graph` route: the shell now
 * fetches cards from the shared API and derives the graph here, so the backend
 * stays a plain data spine. (The API's native `related` edge graph is a separate,
 * not-yet-populated surface — wire it in once those edges exist.)
 */
export function buildGraphData(
  cards: Array<{ id: string; title: string | null; type: string; tags: string[] }>,
  minWeight = 1
): GraphData {
  const edges: GraphEdge[] = []
  const degree: Record<string, number> = {}
  for (let i = 0; i < cards.length; i++) {
    for (let j = i + 1; j < cards.length; j++) {
      const a = cards[i]!
      const b = cards[j]!
      const shared = (a.tags ?? []).filter(t => (b.tags ?? []).includes(t))
      if (shared.length >= minWeight) {
        edges.push({ source: a.id, target: b.id, weight: shared.length })
        degree[a.id] = (degree[a.id] ?? 0) + 1
        degree[b.id] = (degree[b.id] ?? 0) + 1
      }
    }
  }

  const nodes: GraphNode[] = cards.map(c => ({
    id: c.id,
    label: (c.title ?? 'Untitled').slice(0, 40),
    type: c.type,
    tags: c.tags ?? [],
    size: 4 + Math.min(degree[c.id] ?? 0, 12),
  }))

  const byType: Record<string, number> = {}
  const tagCounts: Record<string, number> = {}
  for (const c of cards) {
    byType[c.type] = (byType[c.type] ?? 0) + 1
    for (const t of c.tags ?? []) tagCounts[t] = (tagCounts[t] ?? 0) + 1
  }
  const topTags = Object.entries(tagCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 15)
    .map(([tag, count]) => ({ tag, count }))

  return { nodes, edges, stats: { total: cards.length, byType, topTags } }
}

/**
 * d3-force simulation over the shared graph data. Renderer-agnostic: produces
 * x/y positions on a tick callback; canvas2d / Pixi / three all consume these.
 */
export function useForceGraph(width: number, height: number) {
  let sim: Simulation<GraphNode, GraphEdge> | null = null

  function start(data: GraphData, onTick: () => void) {
    stop()
    sim = forceSimulation(data.nodes)
      .force('charge', forceManyBody().strength(-120))
      .force('link', forceLink<GraphNode, GraphEdge>(data.edges)
        .id(d => d.id)
        .distance(d => 60 / Math.sqrt(d.weight))
        .strength(d => Math.min(0.6, 0.15 * d.weight)))
      .force('center', forceCenter(width / 2, height / 2))
      .force('collide', forceCollide<GraphNode>().radius(d => d.size + 3))
      .on('tick', onTick)
  }

  function reheat() {
    sim?.alpha(0.8).restart()
  }

  function stop() {
    sim?.stop()
    sim = null
  }

  return { start, reheat, stop }
}
