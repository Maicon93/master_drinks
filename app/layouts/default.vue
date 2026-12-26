<script setup lang="ts">
// Loaded here instead of in nuxt.config, so the landing page styles never reach the admin.
import '@fontsource-variable/bodoni-moda/opsz.css'
import '@fontsource-variable/montserrat/wght.css'
import '~/assets/css/main.css'
</script>

<template>
  <div>
    <slot />
  </div>
</template>
