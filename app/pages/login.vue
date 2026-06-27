<template>
  <div class="min-h-screen flex items-center justify-center bg-paper px-4">
    <div class="w-full max-w-sm">
      <h1 class="text-2xl font-semibold text-ink mb-2 text-center lowercase">
        ▦ mymind
      </h1>
      <p class="text-sm text-muted text-center mb-8">
        Your private AI knowledge manager
      </p>

      <form
        class="space-y-3"
        @submit.prevent="handleLogin"
      >
        <input
          v-model="email"
          type="email"
          required
          placeholder="Email"
          :class="[inputBox(), 'px-4 py-3']"
        >
        <input
          v-model="password"
          type="password"
          required
          placeholder="Password"
          :class="[inputBox(), 'px-4 py-3']"
        >
        <button
          type="submit"
          :disabled="loading"
          :class="[actionButton({ variant: 'solid', size: 'lg' }), 'w-full']"
        >
          {{ loading ? 'Signing in…' : 'Sign in' }}
        </button>
      </form>

      <p
        v-if="error"
        class="mt-3 text-xs text-accent text-center"
      >
        {{ error }}
      </p>

      <p class="mt-6 text-xs text-muted text-center">
        <NuxtLink
          to="/signup"
          class="underline underline-offset-2 hover:text-ink"
        >
          Create account
        </NuxtLink>
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { inputBox, actionButton } from '~/design/variants'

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
    password: password.value
  })
  loading.value = false
  if (err) {
    error.value = err.message
  } else {
    navigateTo('/')
  }
}
</script>
