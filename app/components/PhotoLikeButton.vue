<script setup lang="ts">
import type { GalleryPhoto } from '#shared/types/content'

const props = defineProps<{ photo: GalleryPhoto }>()

const { isLiked, countLikes, toggleLike } = usePhotoLikes()

const liked = computed(() => isLiked(props.photo))
const count = computed(() => countLikes(props.photo))
const label = computed(() => {
  const likes = count.value === 1 ? '1 curtida' : `${count.value} curtidas`
  return `Curtir foto, ${likes}: ${props.photo.alt}`
})

/** Only a click pulses, not a like restored from an earlier visit. */
const isPulsing = ref(false)

function toggle() {
  toggleLike(props.photo)
  isPulsing.value = liked.value
}
</script>

<template>
  <button class="like" type="button" :aria-pressed="liked" :aria-label="label" @click="toggle">
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      :class="{ 'like__heart--liked': liked, 'like__heart--pulsing': isPulsing }"
      @animationend="isPulsing = false"
    >
      <path d="M12 20.5C7 16.6 3 13.2 3 8.9C3 6.1 5.1 4 7.7 4C9.4 4 11 4.9 12 6.5C13 4.9 14.6 4 16.3 4C18.9 4 21 6.1 21 8.9C21 13.2 17 16.6 12 20.5Z" />
    </svg>
    <span v-if="count">{{ count.toLocaleString('pt-BR') }}</span>
  </button>
</template>

<style scoped>
.like {
  display: inline-flex;
  align-items: center;
  gap: 0.4375rem;
  min-width: 2.75rem;
  height: 2.75rem;
  padding: 0 0.6875rem;
  border: 0;
  border-radius: var(--photo-radius);
  background: none;
  color: var(--white);
  font: 600 0.875rem/1 var(--font-body);
  font-variant-numeric: tabular-nums;
  text-shadow: 0 1px 3px rgb(0 0 0 / 60%);
  cursor: pointer;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
  touch-action: manipulation;
}

.like:focus-visible {
  outline-offset: -4px;
}

.like svg {
  flex: none;
  width: 1.375rem;
  fill: transparent;
  stroke: currentColor;
  stroke-width: 1.75;
  stroke-linejoin: round;
  filter: drop-shadow(0 1px 2px rgb(0 0 0 / 50%));
  transition: fill 0.15s, stroke 0.15s, transform 0.2s;
}

@media (hover: hover) {
  .like:hover svg {
    transform: scale(1.1);
  }
}

.like svg.like__heart--liked {
  fill: #ff3347;
  stroke: #ff3347;
}

.like__heart--pulsing {
  animation: pulse 0.4s ease-out;
}

@keyframes pulse {
  35% {
    transform: scale(1.35);
  }

  65% {
    transform: scale(0.92);
  }
}
</style>
