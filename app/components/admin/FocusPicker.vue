<script setup lang="ts">
import type { SiteImage } from '#shared/types/content'
import { formatFocus, getImageUrlFor } from '#shared/utils/images'

/** Shows the whole photo to pick the point that must stay in sight, next to the result on the site. */
const props = defineProps<{
  image: SiteImage
  /** Width divided by height of the photo on the site. */
  ratio: number
}>()
const focusX = defineModel<number>('focusX', { required: true })
const focusY = defineModel<number>('focusY', { required: true })

const STEP = 5
const url = computed(() => getImageUrlFor(props.image, 600))
const focus = computed(() => formatFocus({ focusX: focusX.value, focusY: focusY.value }))

function clamp(value: number) {
  return Math.round(Math.min(100, Math.max(0, value)))
}

function pick(event: PointerEvent) {
  // Follows the finger or the mouse while it is pressed.
  if (event.type === 'pointermove' && !event.buttons) return
  const element = event.currentTarget as HTMLElement
  if (event.type === 'pointerdown') element.setPointerCapture(event.pointerId)
  const { left, top, width, height } = element.getBoundingClientRect()
  focusX.value = clamp((event.clientX - left) / width * 100)
  focusY.value = clamp((event.clientY - top) / height * 100)
}

function moveWithKeys(event: KeyboardEvent) {
  const moves: Record<string, [number, number]> = { ArrowLeft: [-STEP, 0], ArrowRight: [STEP, 0], ArrowUp: [0, -STEP], ArrowDown: [0, STEP] }
  const move = moves[event.key]
  if (!move) return
  event.preventDefault()
  focusX.value = clamp(focusX.value + move[0])
  focusY.value = clamp(focusY.value + move[1])
}
</script>

<template>
  <div class="focus">
    <div class="focus__views">
      <figure>
        <div
          class="focus__photo"
          tabindex="0"
          role="application"
          :aria-label="`Ponto principal da foto: ${focusX}% a partir da esquerda e ${focusY}% a partir do topo. Use as setas do teclado para mover.`"
          @pointerdown="pick"
          @pointermove="pick"
          @keydown="moveWithKeys"
        >
          <img :src="url" alt="" :width="image.width" :height="image.height" draggable="false">
          <span class="focus__point" :style="{ left: `${focusX}%`, top: `${focusY}%` }" />
        </div>
        <figcaption>Foto inteira</figcaption>
      </figure>
      <figure>
        <div class="focus__result" :style="{ aspectRatio: ratio }">
          <img :src="url" alt="" :style="{ objectPosition: focus }">
        </div>
        <figcaption>No site</figcaption>
      </figure>
    </div>
    <p class="admin-hint">Toque na parte mais importante da foto. Ela continua aparecendo quando o site corta as bordas.</p>
  </div>
</template>

<style scoped>
.focus {
  display: grid;
  gap: 0.625rem;
}

.focus__views {
  display: grid;
  grid-template-columns: fit-content(calc(100% - 10rem)) auto;
  align-items: end;
  justify-content: center;
  gap: 1rem;
}

.focus figure {
  margin: 0;
  min-width: 0;
}

.focus figcaption {
  margin-top: 0.25rem;
  color: var(--admin-muted);
  font-size: 0.75rem;
  text-align: center;
}

.focus__photo {
  position: relative;
  border-radius: 6px;
  cursor: crosshair;
  touch-action: none;
}

.focus__photo:focus-visible {
  outline: 2px solid var(--q-primary);
  outline-offset: 2px;
}

.focus__photo img {
  display: block;
  width: auto;
  max-width: 100%;
  height: auto;
  max-height: 14rem;
  border-radius: inherit;
}

.focus__point {
  position: absolute;
  width: 1.75rem;
  height: 1.75rem;
  border: 2px solid #fff;
  border-radius: 50%;
  background: radial-gradient(circle, #fff 2px, transparent 3px);
  box-shadow: 0 0 0 1px rgb(0 0 0 / 55%), inset 0 0 0 1px rgb(0 0 0 / 35%), 0 1px 6px rgb(0 0 0 / 50%);
  transform: translate(-50%, -50%);
  pointer-events: none;
}

.focus__result {
  width: 9rem;
  max-height: 14rem;
  overflow: hidden;
  border-radius: 6px;
}

.focus__result img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

@media (max-width: 699px) {
  .focus__views {
    grid-template-columns: fit-content(calc(100% - 7.125rem)) auto;
    gap: 0.625rem;
  }

  .focus__result {
    width: 6.5rem;
  }
}
</style>
