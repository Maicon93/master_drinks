<script setup lang="ts">
import type { Drink } from '#shared/types/content'

defineProps<{ drink: Pick<Drink, 'photo' | 'isNameOnPhoto' | 'glass'> }>()
</script>

<template>
  <!-- Decorative: the name of the drink is always next to it. -->
  <span class="thumbnail" :class="{ 'thumbnail--artwork': drink.isNameOnPhoto }" aria-hidden="true">
    <ResponsiveImage v-if="drink.photo" :image="drink.photo.image" alt="" sizes="104px" :style="{ '--focus': drink.photo.focus }" />
    <GlassIllustration v-else :type="drink.glass" />
  </span>
</template>

<style scoped>
.thumbnail {
  position: relative;
  display: block;
  flex: none;
  width: 4rem;
  aspect-ratio: 1;
  overflow: hidden;
  border-radius: 0.5rem;
  background: var(--panel);
}

.thumbnail :deep(img) {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: var(--focus);
}

/* Zooms into the glass, below the logo and the name printed on the photo. */
.thumbnail--artwork :deep(img) {
  position: absolute;
  top: -88%;
  left: -30%;
  width: 160%;
  max-width: none;
  height: auto;
}

.thumbnail :deep(svg) {
  width: 100%;
  height: 100%;
  padding: 15%;
}
</style>
