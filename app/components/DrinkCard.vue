<script setup lang="ts">
import type { Drink } from '#shared/types/content'

defineProps<{ drink: Drink }>()

const SIZES = '(max-width: 759px) min(74vw, 20rem), (max-width: 1099px) 30vw, 23vw'
</script>

<template>
  <article>
    <div v-if="drink.photo" class="drink-card__frame">
      <!-- Hidden when the photo artwork already carries them. -->
      <div :class="drink.isNameOnPhoto ? 'visually-hidden' : 'drink-card__caption'">
        <h3>{{ drink.name }}</h3>
        <p class="drink-card__style">{{ drink.style }}</p>
      </div>
      <ResponsiveImage :image="drink.photo.image" :alt="drink.photo.alt" :sizes="SIZES" :style="{ '--focus': drink.photo.focus }" />
    </div>

    <div v-else class="drink-card__frame">
      <div class="drink-card__poster">
        <h3>{{ drink.name }}</h3>
        <span class="drink-card__divider" aria-hidden="true" />
        <p class="drink-card__style">{{ drink.style }}</p>
        <GlassIllustration :type="drink.glass" class="drink-card__glass" />
      </div>
    </div>

    <p class="drink-card__ingredients">{{ drink.ingredients.join(', ') }}</p>
  </article>
</template>

<style scoped>
.drink-card__frame {
  position: relative;
  aspect-ratio: 4 / 5;
  overflow: hidden;
  border-radius: var(--photo-radius);
  container-type: inline-size;
}

.drink-card__frame :deep(img) {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: var(--focus);
}

/* Over a plain photo, set like the name printed on the artwork of the others. */
.drink-card__caption {
  position: absolute;
  inset: 0 0 auto;
  z-index: 1;
  padding: 11cqi 7cqi 22cqi;
  background: linear-gradient(rgb(0 0 0 / 78%), rgb(0 0 0 / 55%) 45%, transparent);
  text-align: center;
}

.drink-card__caption h3 {
  margin-bottom: 3cqi;
  font-size: 10cqi;
}

.drink-card__poster {
  display: flex;
  flex-direction: column;
  align-items: center;
  height: 100%;
  padding: 12cqi 6cqi 10cqi;
  background: var(--panel);
  text-align: center;
}

.drink-card__poster h3 {
  font-size: 11.5cqi;
}

/* Same dash, dot, dash used in the photo artwork. */
.drink-card__divider {
  flex: none;
  width: 34%;
  height: 5px;
  margin-block: 5cqi 4cqi;
  background:
    radial-gradient(circle, currentColor 2px, transparent 2.5px) center / 5px 5px no-repeat,
    linear-gradient(to right, transparent, currentColor 42%, transparent 42%, transparent 58%, currentColor 58%, transparent) center / 100% 1px no-repeat;
}

.drink-card__style {
  font-family: var(--font-display);
  font-size: max(0.8125rem, 6.4cqi);
  line-height: 1.25;
}

.drink-card__glass {
  flex: 1;
  min-height: 0;
  margin-top: 7cqi;
}

.drink-card__poster:hover :deep(.glass__liquid) {
  opacity: 0.45;
}

.drink-card__ingredients {
  margin-top: 1rem;
  color: var(--muted);
  font-size: 0.9375rem;
  line-height: 1.5;
}
</style>
