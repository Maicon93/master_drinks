<script setup lang="ts">
import type { SiteImage } from '#shared/types/content'
import { getImageSources } from '#shared/utils/images'

const props = defineProps<{ image: SiteImage, alt: string, sizes: string }>()

const sources = computed(() => getImageSources(props.image))
</script>

<template>
  <picture>
    <source v-if="sources.avif" type="image/avif" :srcset="sources.avif" :sizes="sizes">
    <img :sizes="sizes" :srcset="sources.srcset" :src="sources.fallback" :alt="alt" :width="image.width" :height="image.height" loading="lazy">
  </picture>
</template>
