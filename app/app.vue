<script setup lang="ts">
useHead({
  meta: [{ name: 'viewport', content: 'width=device-width, initial-scale=1' }],
  link: [{ rel: 'icon', href: '/favicon.ico' }],
  htmlAttrs: { lang: 'en' },
})

const title = 'mymind — Nuxt'
const description = 'A privacy-first, AI-powered visual knowledge manager (Nuxt variant).'
useSeoMeta({ title, description, ogTitle: title, ogDescription: description })

// Global step-feedback badge state (singleton)
const { state, progress, activeSubStep, reset } = useStepFeedback()
</script>

<template>
  <UApp>
    <NuxtPage />
    <StepBadge
      :state="state"
      :progress="progress"
      :active-sub-step="activeSubStep"
      @dismiss="reset"
    />
    <CommandPalette />
  </UApp>
</template>
