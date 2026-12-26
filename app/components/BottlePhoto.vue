<script setup lang="ts">
import type { Bottle } from '#shared/types/content'

const props = withDefaults(defineProps<{
  bottle: Bottle
  /** Empty when the text next to it already names the drink. */
  alt?: string
}>(), { alt: '' })

/** No bottle is taller than 260 pixels on the page. */
const sizes = computed(() => `${Math.max(96, Math.ceil(260 * props.bottle.image.width / props.bottle.image.height))}px`)
</script>

<template>
  <!-- The height comes from the parent. -->
  <span class="bottle">
    <ResponsiveImage :image="bottle.image" :alt="alt" :sizes="sizes" />
  </span>
</template>

<style scoped>
.bottle {
  position: relative;
  display: block;
  flex: none;
}

/* Contact shadow, right under the base. */
.bottle::before {
  content: '';
  position: absolute;
  inset: auto -8% -2.5%;
  height: 7%;
  border-radius: 50%;
  background: radial-gradient(closest-side, rgb(0 0 0 / 75%), rgb(0 0 0 / 35%) 55%, transparent);
}

.bottle :deep(picture) {
  position: relative;
  display: block;
  height: 100%;
}

.bottle :deep(img) {
  width: auto;
  max-width: none;
  height: 100%;
}
</style>
