<script setup lang="ts">
defineProps<{
  count: number
  current: number
  /** What each dot shows when clicked. Without them the dots only mark the position. */
  labels?: string[]
}>()
defineEmits<{ select: [index: number] }>()
</script>

<template>
  <div v-if="labels" class="dots dots--clickable">
    <button
      v-for="(label, index) in labels"
      :key="label"
      type="button"
      :aria-label="label"
      :aria-current="index === current || undefined"
      @click="$emit('select', index)"
    >
      <span class="dots__dot" :class="{ 'dots__dot--current': index === current }" />
    </button>
  </div>
  <div v-else class="dots" aria-hidden="true">
    <span v-for="index in count" :key="index" class="dots__dot" :class="{ 'dots__dot--current': index - 1 === current }" />
  </div>
</template>

<style scoped>
.dots {
  display: flex;
  justify-content: center;
  gap: 0.625rem;
  min-height: 0.375rem;
  margin-top: 2rem;
}

.dots__dot {
  width: 0.375rem;
  height: 0.375rem;
  border-radius: 50%;
  background: var(--white);
  opacity: 0.25;
  transition: opacity 0.4s;
}

.dots__dot--current {
  opacity: 1;
}

.dots--clickable {
  gap: 0;
}

/* Big enough for a finger, without moving the dots away from where they would be. */
.dots button {
  display: grid;
  place-items: center;
  width: 2rem;
  height: 2.75rem;
  margin-block: -1.1875rem;
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  cursor: pointer;
}

.dots button:focus-visible {
  outline-offset: -4px;
}

@media (max-width: 759px) {
  .dots {
    margin-top: 1.5rem;
  }
}
</style>
