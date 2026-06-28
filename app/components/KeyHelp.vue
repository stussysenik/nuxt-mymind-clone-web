<template>
  <Teleport to="body">
    <Transition name="cmdk">
      <div
        v-if="open"
        class="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-ink/30 backdrop-blur-[2px]"
        @click.self="close"
      >
        <div
          :class="[panel(), 'w-full max-w-md max-h-[80vh] overflow-y-auto shadow-hard-lg']"
          role="dialog"
          aria-modal="true"
          aria-label="Keyboard shortcuts"
        >
          <div class="flex items-center gap-2 px-4 py-3 border-b-2 border-line">
            <UIcon name="i-ph-keyboard-light" class="w-4 h-4 text-faint" />
            <span class="text-xs uppercase tracking-wider text-faint">Keyboard shortcuts</span>
            <Kbd keys="esc" class="ml-auto" />
          </div>

          <div class="p-3 space-y-4">
            <section v-for="group in grouped" :key="group.name">
              <h3 class="px-1 pb-1.5 text-[10px] uppercase tracking-wider text-faint">{{ group.name }}</h3>
              <ul>
                <li
                  v-for="item in group.items"
                  :key="item.id"
                  class="flex items-center gap-3 px-1 py-1.5 text-sm"
                >
                  <span class="min-w-0 flex-1 truncate text-ink">{{ item.label }}</span>
                  <Kbd :keys="item.keys" />
                </li>
              </ul>
            </section>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, watch } from 'vue'
import { panel } from '~/design/variants'
import { useKeyboard, type KeyAction } from '~/composables/useKeyboard'

const open = useState('keyhelp-open', () => false)
const { pushLayer, actions } = useKeyboard()

// Only bound, non-dev actions are worth documenting in the help sheet.
const grouped = computed(() => {
  const order: string[] = []
  const byGroup = new Map<string, KeyAction[]>()
  for (const a of actions) {
    if (a.dev || !a.keys) continue
    if (a.when && !a.when()) continue
    if (!byGroup.has(a.group)) { byGroup.set(a.group, []); order.push(a.group) }
    byGroup.get(a.group)!.push(a)
  }
  return order.map(name => ({ name, items: byGroup.get(name)! }))
})

watch(open, (isOpen) => {
  if (isOpen) pushLayer('key-help', () => { open.value = false })
})

function close() { open.value = false }
</script>

<style scoped>
.cmdk-enter-active,
.cmdk-leave-active { transition: opacity 0.15s ease; }
.cmdk-enter-from,
.cmdk-leave-to { opacity: 0; }
</style>
