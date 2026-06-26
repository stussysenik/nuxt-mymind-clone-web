<template>
  <div class="min-h-screen flex items-center justify-center bg-neutral-50 dark:bg-neutral-950 px-4">
    <div class="w-full max-w-sm">
      <h1 class="text-2xl font-semibold text-neutral-900 dark:text-white mb-2 text-center">
        mymind
      </h1>
      <p class="text-sm text-neutral-500 text-center mb-8">
        Your private AI knowledge manager
      </p>

      <form class="space-y-3" @submit.prevent="handleLogin">
        <input
          v-model="email"
          type="email"
          required
          placeholder="Email"
          class="w-full px-4 py-3 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm outline-none focus:ring-2 ring-neutral-300 dark:ring-neutral-600"
        >
        <input
          v-model="password"
          type="password"
          required
          placeholder="Password"
          class="w-full px-4 py-3 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm outline-none focus:ring-2 ring-neutral-300 dark:ring-neutral-600"
        >
        <button
          type="submit"
          :disabled="loading"
          class="w-full py-3 rounded-xl bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 text-sm font-medium disabled:opacity-50"
        >
          {{ loading ? 'Signing in…' : 'Sign in' }}
        </button>
      </form>

      <p v-if="error" class="mt-3 text-xs text-red-500 text-center">
        {{ error }}
      </p>

      <p class="mt-6 text-xs text-neutral-400 text-center">
        <NuxtLink to="/signup" class="underline underline-offset-2">
          Create account
        </NuxtLink>
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: false })
useSeoMeta({ title: 'Sign in — mymind' })

const supabase = useSupabaseClient()
const email = ref('')
const password = ref('')
const loading = ref(false)
const error = ref('')

async function handleLogin() {
  loading.value = true
  error.value = ''
  const { error: err } = await supabase.auth.signInWithPassword({
    email: email.value,
    password: password.value,
  })
  loading.value = false
  if (err) {
    error.value = err.message
  }
  else {
    navigateTo('/')
  }
}
</script>
