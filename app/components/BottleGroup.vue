<script setup lang="ts">
import type { Bottle } from '#shared/types/content'
import { arrangeBottles } from '#shared/utils/bottles'

/** The parent sets `--bottle-height`, the height of a bottle of regular size, and `--shelf`, a fraction of it. */
const props = defineProps<{ bottles: Bottle[] }>()

const arrangement = computed(() => arrangeBottles(props.bottles))
</script>

<template>
  <div class="bottles" :class="{ 'bottles--shelf': arrangement.hasShelf }" :style="{ '--fit': arrangement.fit }">
    <ul class="bottles__list" aria-label="Bebidas incluídas">
      <li
        v-for="bottle in arrangement.bottles"
        :key="bottle.id"
        class="bottles__item"
        :class="{ 'bottles__item--behind': bottle.isBehind }"
        :style="{ '--scale': bottle.scale }"
      >
        <BottlePhoto class="bottles__photo" :bottle="bottle" :alt="bottle.alt" />
        <span class="bottles__name" aria-hidden="true">{{ bottle.name }}</span>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.bottles {
  --height: calc(var(--bottle-height) * var(--fit));
  position: relative;
  flex: none;
}

/* Shelf of the bottles behind. */
.bottles--shelf::before {
  content: '';
  position: absolute;
  inset: auto -2% 0;
  height: calc(var(--height) * var(--shelf));
  border-top: 1px solid rgb(244 236 227 / 60%);
  background: linear-gradient(rgb(255 240 222 / 16%), transparent 90%);
  mask-image: linear-gradient(to right, transparent, #000 8%, #000 92%, transparent);
}

.bottles__list {
  display: flex;
  align-items: flex-end;
  gap: calc(var(--height) * 0.05);
}

.bottles--shelf .bottles__list {
  gap: 0;
}

.bottles__item {
  position: relative;
  z-index: 1;
}

/* The necks in front fit between the bottles behind, whose labels stay above the shoulders of the front ones. */
.bottles--shelf .bottles__item + .bottles__item {
  margin-left: calc(var(--height) * -0.068);
}

.bottles__item--behind {
  z-index: 0;
  margin-bottom: calc(var(--height) * var(--shelf));
}

.bottles__photo {
  height: calc(var(--height) * var(--scale));
}

.bottles__item--behind .bottles__photo {
  filter: brightness(0.92);
}

.bottles__photo :deep(img) {
  transition: transform 0.4s ease-out;
}

.bottles__name {
  position: absolute;
  bottom: calc(100% + 0.625rem);
  left: 50%;
  padding: 0.25rem 0.625rem;
  border-radius: 0.375rem;
  background: var(--white);
  color: var(--ink);
  font-size: 0.8125rem;
  font-weight: 600;
  line-height: 1.4;
  white-space: nowrap;
  opacity: 0;
  pointer-events: none;
  transform: translateX(-50%);
  transition: opacity 0.2s;
}

@media (hover: hover) {
  .bottles__item:hover .bottles__name {
    opacity: 1;
  }

  /* Keeps the name above the next bottles in front, which may be taller. */
  .bottles__item:not(.bottles__item--behind):hover {
    z-index: 2;
  }
}

@media (hover: hover) and (prefers-reduced-motion: no-preference) {
  .bottles__item:hover .bottles__photo :deep(img) {
    transform: translateY(-4px);
  }
}
</style>
