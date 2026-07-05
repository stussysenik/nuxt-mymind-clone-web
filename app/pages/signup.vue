<template>
  <div class="min-h-screen flex items-center justify-center bg-paper px-4">
    <div class="w-full max-w-sm">
      <h1 class="text-2xl font-semibold text-ink mb-2 text-center lowercase">
        ▦ mymind
      </h1>
      <p class="text-sm text-muted text-center mb-8">
        Build your private AI knowledge manager
      </p>

      <form
        class="space-y-3"
        @submit.prevent="handleSignup"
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
          minlength="6"
          placeholder="Password"
          :class="[inputBox(), 'px-4 py-3']"
        >
        <button
          type="submit"
          :disabled="loading"
          :class="[actionButton({ variant: 'solid', size: 'lg' }), 'w-full']"
        >
          {{ loading ? 'Creating account…' : 'Create account' }}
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
          to="/login"
          class="underline underline-offset-2 hover:text-ink"
        >
          Already have an account? Sign in
        </NuxtLink>
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { inputBox, actionButton } from '~/design/variants'

definePageMeta({ layout: false })
useSeoMeta({ title: 'Create account — mymind' })

const { signup } = useAuth()
const email = ref('')
const password = ref('')
const loading = ref(false)
const error = ref('')

async function handleSignup() {
  loading.value = true
  error.value = ''
  try {
    // Surreal's `account` access mints a JWT immediately — no email round-trip.
    await signup(email.value, password.value)
    navigateTo('/')
  } catch (e: unknown) {
    error.value = e instanceof Error ? e.message : 'Sign up failed'
  } finally {
    loading.value = false
  }
}
</script>
