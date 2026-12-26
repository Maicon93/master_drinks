<script setup lang="ts">
import type { GalleryPhoto } from '#shared/types/content'
import { getImageSources } from '#shared/utils/images'

const props = defineProps<{ photos: GalleryPhoto[] }>()

const dialog = useTemplateRef('dialog')
const currentIndex = ref<number>()

const SWIPE_DISTANCE = 50
let dragStart: number | undefined
let hasSwiped = false

const slides = props.photos.map((photo) => {
  const { width, height } = photo.image
  const ratio = width / height
  return {
    photo,
    ...getImageSources(photo.image),
    sizes: `min(100vw, ${Math.round(ratio * 80)}svh)`,
    style: { '--photo-width': `${width}px`, '--photo-ratio': ratio },
  }
})

const currentSlide = computed(() => currentIndex.value === undefined ? undefined : slides[currentIndex.value])

async function open(index: number) {
  currentIndex.value = index
  // The close button must exist before the dialog opens to receive the focus.
  await nextTick()
  dialog.value?.showModal()
}

function close() {
  dialog.value?.close()
}

function move(offset: number) {
  if (currentIndex.value === undefined) return
  currentIndex.value = (currentIndex.value + offset + slides.length) % slides.length
}

function startDrag(event: PointerEvent) {
  hasSwiped = false
  dragStart = event.isPrimary ? event.clientX : undefined
}

function endDrag(event: PointerEvent) {
  if (dragStart === undefined) return
  const distance = event.clientX - dragStart
  dragStart = undefined
  if (Math.abs(distance) < SWIPE_DISTANCE || slides.length < 2) return
  hasSwiped = true
  move(distance < 0 ? 1 : -1)
}

/** A swipe also ends in a click, which must not close the dialog. */
function closeFromOutside(event: MouseEvent) {
  if (hasSwiped) {
    hasSwiped = false
    return
  }
  if (!(event.target as Element).closest('img, button, .lightbox__info')) close()
}

defineExpose({ open })
</script>

<template>
  <!-- A modal dialog keeps the focus inside, closes with Esc and gives the focus back by itself. -->
  <dialog
    ref="dialog"
    class="lightbox"
    aria-label="Fotos dos eventos"
    @close="currentIndex = undefined"
    @click="closeFromOutside"
    @pointerdown="startDrag"
    @pointerup="endDrag"
    @pointercancel="dragStart = undefined"
    @keydown.left.prevent="move(-1)"
    @keydown.right.prevent="move(1)"
  >
    <template v-if="currentSlide && currentIndex !== undefined">
      <button class="lightbox__close" type="button" autofocus @click="close">Fechar</button>

      <picture :key="currentIndex">
        <source v-if="currentSlide.avif" type="image/avif" :srcset="currentSlide.avif" :sizes="currentSlide.sizes">
        <img
          :srcset="currentSlide.srcset"
          :sizes="currentSlide.sizes"
          :src="currentSlide.fallback"
          :alt="currentSlide.photo.alt"
          :width="currentSlide.photo.image.width"
          :height="currentSlide.photo.image.height"
          :style="currentSlide.style"
          draggable="false"
        >
      </picture>

      <div class="lightbox__info">
        <PhotoLikeButton class="lightbox__like" :photo="currentSlide.photo" />
        <p class="lightbox__caption">{{ currentSlide.photo.caption }}</p>
        <template v-if="slides.length > 1">
          <p aria-live="polite">
            <span class="visually-hidden">Foto </span>{{ currentIndex + 1 }} de {{ slides.length }}
          </p>
          <button class="lightbox__arrow" type="button" aria-label="Foto anterior" @click="move(-1)">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H4M10 6L4 12L10 18" /></svg>
          </button>
          <button class="lightbox__arrow" type="button" aria-label="Próxima foto" @click="move(1)">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12H20M14 6L20 12L14 18" /></svg>
          </button>
        </template>
      </div>
    </template>
  </dialog>
</template>

<style scoped>
.lightbox {
  width: 100vw;
  max-width: none;
  height: 100dvh;
  max-height: none;
  padding: 0;
  border: 0;
  background: #050504;
  color: var(--white);
  touch-action: pan-y pinch-zoom;
  user-select: none;
}

.lightbox[open] {
  display: grid;
  grid-template-rows: 4.5rem minmax(0, 1fr) auto;
  justify-items: center;
}

.lightbox::backdrop {
  background: none;
}

.lightbox picture {
  align-self: center;
}

/* As large as the screen allows, never larger than the file. */
.lightbox img {
  width: min(100vw, var(--photo-width), (100dvh - 10rem) * var(--photo-ratio));
  height: auto;
}

.lightbox button {
  border: 0;
  background: none;
  color: inherit;
  cursor: pointer;
}

.lightbox__close {
  justify-self: end;
  align-self: center;
  min-height: 3rem;
  margin-right: var(--gutter);
  padding: 0 0.5rem;
  font: 600 0.9375rem var(--font-body);
}

.lightbox__info {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  width: 100%;
  min-height: 5.5rem;
  padding-inline: var(--gutter);
}

.lightbox__caption {
  flex: 1;
}

.lightbox__info p + p {
  margin-right: 0.75rem;
  color: var(--muted);
  white-space: nowrap;
}

/* Lines the heart up with the page margin. */
.lightbox__like {
  margin-left: -0.6875rem;
}

.lightbox button.lightbox__arrow {
  display: grid;
  flex: none;
  place-items: center;
  width: 3rem;
  height: 3rem;
  padding: 0;
  border: 1px solid var(--muted);
  border-radius: 2px;
  transition: background-color 0.2s, color 0.2s;
}

.lightbox button.lightbox__arrow:hover {
  background: var(--white);
  color: var(--ink);
}

.lightbox__arrow svg {
  width: 1.25rem;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.5;
}
</style>

<style>
html:has(.lightbox[open]) {
  overflow: hidden;
}
</style>
