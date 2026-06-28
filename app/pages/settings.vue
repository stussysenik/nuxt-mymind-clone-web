<template>
  <div class="min-h-screen bg-paper">
    <NavBar />

    <main id="main" class="pt-20 pb-32 px-6 max-w-lg mx-auto">
      <h1 class="text-sm font-medium text-muted mb-6">
        Settings
      </h1>

      <section class="space-y-6">
        <!-- Appearance -->
        <div :class="[panel(), 'p-5']">
          <h2 class="text-xs font-semibold uppercase tracking-wide text-faint mb-3">
            Appearance
          </h2>
          <div class="flex items-center justify-between">
            <span class="text-sm text-ink">Theme</span>
            <div class="flex gap-1 border-2 border-line bg-surface-2 p-0.5">
              <button
                v-for="m in ['light', 'dark', 'system']"
                :key="m"
                :class="[
                  'text-xs px-3 py-1 capitalize transition-colors',
                  colorMode.preference === m ? 'bg-ink text-paper' : 'text-muted hover:text-ink'
                ]"
                @click="colorMode.preference = m"
              >
                {{ m }}
              </button>
            </div>
          </div>
        </div>

        <!-- Default graph renderer -->
        <div :class="[panel(), 'p-5']">
          <h2 class="text-xs font-semibold uppercase tracking-wide text-faint mb-3">
            Knowledge Graph
          </h2>
          <div class="flex items-center justify-between">
            <span class="text-sm text-ink">Default renderer</span>
            <div class="flex gap-1 border-2 border-line bg-surface-2 p-0.5">
              <button
                v-for="r in ['canvas2d', 'webgl', 'three']"
                :key="r"
                :class="[
                  'text-xs px-3 py-1 transition-colors',
                  graphRenderer === r ? 'bg-ink text-paper' : 'text-muted hover:text-ink'
                ]"
                @click="graphRenderer = r"
              >
                {{ r }}
              </button>
            </div>
          </div>
        </div>

        <!-- Data -->
        <div :class="[panel(), 'p-5']">
          <h2 class="text-xs font-semibold uppercase tracking-wide text-faint mb-3">
            Account
          </h2>
          <p class="text-sm text-muted">
            Signed in as <span class="text-ink">{{ user?.email ?? 'guest' }}</span>
          </p>
          <button
            v-if="user"
            class="mt-3 text-xs text-accent hover:underline"
            @click="signOut"
          >
            Sign out
          </button>
          <NuxtLink
            v-else
            to="/login"
            class="mt-3 inline-block text-xs text-ink hover:underline"
          >Sign in</NuxtLink>
        </div>
      </section>
    </main>
  </div>
</template>

<script setup lang="ts">
import { panel } from '~/design/variants'

useSeoMeta({ title: 'Settings — mymind' })

const colorMode = useColorMode()
const user = useSupabaseUser()
const supabase = useSupabaseClient()

const graphRenderer = useState<string>('pref-graph-renderer', () => 'canvas2d')

async function signOut() {
  await supabase.auth.signOut()
  navigateTo('/login')
}
</script>
