<script setup lang="ts">
import type { SiteImage } from '#shared/types/content'
import { getImageUrlFor } from '#shared/utils/images'

/** Small decorative version of an image: the name is always next to it. */
withDefaults(defineProps<{ image: SiteImage | null, focus?: string, fit?: 'cover' | 'contain' }>(), { focus: '50% 50%', fit: 'cover' })
</script>

<template>
  <span class="thumb" :class="`thumb--${fit}`">
    <img v-if="image" :src="getImageUrlFor(image, 180)" alt="" loading="lazy" draggable="false" :style="{ objectPosition: focus }">
  </span>
</template>

<style scoped>
/* The parent sets the size. */
.thumb {
  display: block;
  flex: none;
  overflow: hidden;
  border-radius: 6px;
  background: #1d1a17;
}

.thumb img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.thumb--contain {
  padding: 0.375rem;
}

.thumb--contain img {
  object-fit: contain;
}
</style>
