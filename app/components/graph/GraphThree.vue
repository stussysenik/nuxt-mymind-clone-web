<template>
  <div ref="hostEl" class="w-full h-full" />
</template>

<script setup lang="ts">
import * as THREE from 'three'
import {
  forceSimulation, forceManyBody, forceLink, forceCenter, forceCollide,
} from 'd3-force'
import type { GraphData, GraphNode } from '~/composables/useForceGraph'
import { typeColor } from '~/composables/useForceGraph'

const props = defineProps<{ data: GraphData; width: number; height: number }>()
const emit = defineEmits<{ select: [node: GraphNode] }>()

const hostEl = ref<HTMLElement | null>(null)

interface Node3D extends GraphNode { z?: number; vz?: number }

let renderer: THREE.WebGLRenderer | null = null
let scene: THREE.Scene | null = null
let camera: THREE.PerspectiveCamera | null = null
let frame = 0
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let sim: any = null
let meshes: Map<string, THREE.Mesh> = new Map()
let lineSeg: THREE.LineSegments | null = null
const raycaster = new THREE.Raycaster()
const pointer = new THREE.Vector2()

function onClick(ev: MouseEvent) {
  if (!camera || !scene) return
  const rect = renderer!.domElement.getBoundingClientRect()
  pointer.x = ((ev.clientX - rect.left) / props.width) * 2 - 1
  pointer.y = -((ev.clientY - rect.top) / props.height) * 2 + 1
  raycaster.setFromCamera(pointer, camera)
  const hits = raycaster.intersectObjects([...meshes.values()])
  if (hits.length) {
    const id = hits[0]!.object.userData.id as string
    const node = props.data.nodes.find(n => n.id === id)
    if (node) emit('select', node)
  }
}

onMounted(() => {
  if (!hostEl.value) return
  scene = new THREE.Scene()
  camera = new THREE.PerspectiveCamera(60, props.width / props.height, 0.1, 4000)
  camera.position.z = 600
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
  renderer.setSize(props.width, props.height)
  renderer.setPixelRatio(window.devicePixelRatio)
  hostEl.value.appendChild(renderer.domElement)
  renderer.domElement.addEventListener('click', onClick)

  scene.add(new THREE.AmbientLight(0xffffff, 0.9))
  const dir = new THREE.DirectionalLight(0xffffff, 0.6)
  dir.position.set(1, 1, 1)
  scene.add(dir)

  const nodes = props.data.nodes as Node3D[]
  for (const n of nodes) {
    const geo = new THREE.SphereGeometry(n.size, 16, 16)
    const mat = new THREE.MeshStandardMaterial({ color: new THREE.Color(typeColor(n.type)) })
    const mesh = new THREE.Mesh(geo, mat)
    mesh.userData.id = n.id
    meshes.set(n.id, mesh)
    scene.add(mesh)
  }

  const lineGeo = new THREE.BufferGeometry()
  const lineMat = new THREE.LineBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.25 })
  lineSeg = new THREE.LineSegments(lineGeo, lineMat)
  scene.add(lineSeg)

  sim = forceSimulation(nodes as never)
    .force('charge', forceManyBody().strength(-140))
    .force('link', forceLink(props.data.edges as never).id((d: never) => (d as GraphNode).id).distance(70))
    .force('center', forceCenter(0, 0))
    .force('collide', forceCollide().radius((d: never) => (d as GraphNode).size + 4))

  // pseudo-3D: jitter z via charge on a third axis
  sim.on('tick', () => {
    for (const n of nodes) {
      if (n.z == null) n.z = (Math.sin(n.x ?? 0) * 80)
    }
  })

  const animate = () => {
    frame = requestAnimationFrame(animate)
    const positions: number[] = []
    for (const n of nodes as Node3D[]) {
      const m = meshes.get(n.id)
      if (m && n.x != null) m.position.set(n.x, n.y!, n.z ?? 0)
    }
    for (const e of props.data.edges) {
      const s = e.source as Node3D
      const t = e.target as Node3D
      if (s.x == null || t.x == null) continue
      positions.push(s.x, s.y!, s.z ?? 0, t.x, t.y!, t.z ?? 0)
    }
    lineSeg!.geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
    scene!.rotation.y += 0.0015
    renderer!.render(scene!, camera!)
  }
  animate()
})

onUnmounted(() => {
  cancelAnimationFrame(frame)
  sim?.stop()
  renderer?.domElement.removeEventListener('click', onClick)
  renderer?.dispose()
  meshes.forEach(m => { m.geometry.dispose(); (m.material as THREE.Material).dispose() })
  meshes.clear()
  renderer = null
  scene = null
})
</script>
