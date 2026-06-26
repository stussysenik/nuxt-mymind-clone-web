<template>
  <div class="min-h-screen bg-neutral-50 dark:bg-neutral-950">
    <NavBar />

    <main class="pt-20 pb-32 px-6 max-w-lg mx-auto">
      <h1 class="text-sm font-medium text-neutral-500 mb-6">Settings</h1>

      <section class="space-y-6">
        <!-- Appearance -->
        <div class="bg-white dark:bg-neutral-900 rounded-xl p-5 border border-neutral-100 dark:border-neutral-800">
          <h2 class="text-xs font-semibold uppercase tracking-wide text-neutral-400 mb-3">Appearance</h2>
          <div class="flex items-center justify-between">
            <span class="text-sm text-neutral-700 dark:text-neutral-200">Theme</span>
            <div class="flex gap-1 bg-neutral-100 dark:bg-neutral-800 rounded-lg p-0.5">
              <button
                v-for="m in ['light', 'dark', 'system']"
                :key="m"
                :class="[
                  'text-xs px-3 py-1 rounded-md capitalize transition-colors',
                  colorMode.preference === m ? 'bg-white dark:bg-neutral-700 shadow-sm text-neutral-900 dark:text-white' : 'text-neutral-500',
                ]"
                @click="colorMode.preference = m"
              >
                {{ m }}
              </button>
            </div>
          </div>
        </div>

        <!-- Default graph renderer -->
        <div class="bg-white dark:bg-neutral-900 rounded-xl p-5 border border-neutral-100 dark:border-neutral-800">
          <h2 class="text-xs font-semibold uppercase tracking-wide text-neutral-400 mb-3">Knowledge Graph</h2>
          <div class="flex items-center justify-between">
            <span class="text-sm text-neutral-700 dark:text-neutral-200">Default renderer</span>
            <div class="flex gap-1 bg-neutral-100 dark:bg-neutral-800 rounded-lg p-0.5">
              <button
                v-for="r in ['canvas2d', 'webgl', 'three']"
                :key="r"
                :class="[
                  'text-xs px-3 py-1 rounded-md transition-colors',
                  graphRenderer === r ? 'bg-white dark:bg-neutral-700 shadow-sm text-neutral-900 dark:text-white' : 'text-neutral-500',
                ]"
                @click="graphRenderer = r"
              >
                {{ r }}
              </button>
            </div>
          </div>
        </div>

        <!-- Data -->
        <div class="bg-white dark:bg-neutral-900 rounded-xl p-5 border border-neutral-100 dark:border-neutral-800">
          <h2 class="text-xs font-semibold uppercase tracking-wide text-neutral-400 mb-3">Account</h2>
          <p class="text-sm text-neutral-500">Signed in as <span class="text-neutral-800 dark:text-neutral-200">{{ user?.email ?? 'guest' }}</span></p>
          <button v-if="user" class="mt-3 text-xs text-red-500 hover:underline" @click="signOut">Sign out</button>
          <NuxtLink v-else to="/login" class="mt-3 inline-block text-xs text-neutral-900 dark:text-white hover:underline">Sign in</NuxtLink>
        </div>
      </section>
    </main>
  </div>
</template>

<script setup lang="ts">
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
