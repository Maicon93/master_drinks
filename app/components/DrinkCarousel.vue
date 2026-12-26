<script setup lang="ts">
import type { Drink } from '#shared/types/content'

defineProps<{ drinks: Drink[] }>()

const SLIDE_DURATION = 650
const REWIND_DURATION = 1100
/** Mouse movement, in pixels, that turns a press into a drag. */
const DRAG_THRESHOLD = 4
/** How far ahead, in milliseconds, the speed of a released drag carries the cards. */
const DRAG_MOMENTUM = 180
const SETTLE_DELAY = 120

const carousel = useTemplateRef('carousel')
const viewport = useTemplateRef('viewport')
const { restart: restartAutoplay, isPressed } = useAutoplay(carousel, () => move(1))

/** Scroll offsets where a card lines up with the page container. */
const stops = ref<number[]>([])
const currentStop = ref(0)
const isDragging = ref(false)

let settleTimer: ReturnType<typeof setTimeout> | undefined
let animationFrame: number | undefined
let targetStop = 0
let resizeObserver: ResizeObserver | undefined
let drag: { startX: number, startScroll: number, lastX: number, lastTime: number, speed: number } | undefined

function measure() {
  const element = viewport.value
  if (!element) return
  // Whole-pixel offsets would miss the snap points by a fraction and make the browser nudge the cards.
  const cards = [...element.querySelectorAll('li')].map(card => card.getBoundingClientRect().left)
  const firstCard = cards[0] ?? 0
  const maxScroll = element.scrollWidth - element.clientWidth
  const offsets = cards.map(card => Math.min(card - firstCard, maxScroll))
  // The last cards share the final offset, give or take a rounding pixel.
  stops.value = offsets.filter((offset, index) => index === 0 || offset - offsets[index - 1]! > 2)
  currentStop.value = findNearestStop(element.scrollLeft)
}

function findNearestStop(scroll: number) {
  return stops.value.reduce(
    (nearest, offset, index) => Math.abs(offset - scroll) < Math.abs(stops.value[nearest]! - scroll) ? index : nearest,
    0,
  )
}

/** Snapping fights scripted movement, so it is only on while the browser controls the scroll. */
function setSnapping(isEnabled: boolean) {
  if (viewport.value) viewport.value.style.scrollSnapType = isEnabled ? '' : 'none'
}

function isSnapping() {
  return !viewport.value?.style.scrollSnapType
}

function stopAnimation() {
  if (animationFrame !== undefined) cancelAnimationFrame(animationFrame)
  animationFrame = undefined
}

/** Scrolls only the carousel, never the page. */
function goTo(stop: number, duration = SLIDE_DURATION) {
  const element = viewport.value
  const end = stops.value[stop]
  if (!element || end === undefined) return
  stopAnimation()
  clearTimeout(settleTimer)
  targetStop = stop
  currentStop.value = stop
  setSnapping(false)

  const start = element.scrollLeft
  const startTime = performance.now()
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  let isDone = false

  function step(time: number) {
    // One extra frame, so the last scroll event still counts as part of the animation.
    if (isDone) {
      animationFrame = undefined
      setSnapping(true)
      return
    }
    const progress = reduceMotion ? 1 : Math.min(Math.max((time - startTime) / duration, 0), 1)
    const eased = 1 - (1 - progress) ** 4
    element!.scrollLeft = start + (end! - start) * eased
    isDone = progress === 1
    animationFrame = requestAnimationFrame(step)
  }
  animationFrame = requestAnimationFrame(step)
}

/** Moves one card and goes around at both ends. */
function move(direction: 1 | -1) {
  const count = stops.value.length
  if (count < 2) return
  const from = animationFrame === undefined ? currentStop.value : targetStop
  const next = (from + direction + count) % count
  goTo(next, Math.abs(next - from) > 1 ? REWIND_DURATION : SLIDE_DURATION)
}

function moveManually(direction: 1 | -1) {
  move(direction)
  restartAutoplay()
}

function handleKey(event: KeyboardEvent) {
  const actions: Record<string, () => void> = {
    ArrowLeft: () => move(-1),
    ArrowRight: () => move(1),
    Home: () => goTo(0),
    End: () => goTo(stops.value.length - 1),
  }
  const action = actions[event.key]
  if (!action || event.altKey || event.ctrlKey || event.metaKey) return
  event.preventDefault()
  action()
  restartAutoplay()
}

/** After a touch or a wheel interrupts an animation, lines the cards up again. */
function settleSoon() {
  clearTimeout(settleTimer)
  settleTimer = setTimeout(() => {
    const element = viewport.value
    if (!element || isPressed.value || drag || animationFrame !== undefined || isSnapping()) return
    goTo(findNearestStop(element.scrollLeft))
  }, SETTLE_DELAY)
}

function handleScroll() {
  const element = viewport.value
  if (!element || animationFrame !== undefined) return
  currentStop.value = findNearestStop(element.scrollLeft)
  restartAutoplay()
  if (!isSnapping()) settleSoon()
}

function handleWheel(event: WheelEvent) {
  if (animationFrame === undefined || Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return
  stopAnimation()
  settleSoon()
}

/** Touch already scrolls natively, so only the mouse needs dragging. */
function startDrag(event: PointerEvent) {
  const element = viewport.value
  if (!element || event.pointerType !== 'mouse' || event.button !== 0) return
  stopAnimation()
  drag = {
    startX: event.clientX,
    startScroll: element.scrollLeft,
    lastX: event.clientX,
    lastTime: event.timeStamp,
    speed: 0,
  }
}

function moveDrag(event: PointerEvent) {
  const element = viewport.value
  if (!element || !drag) return
  const distance = event.clientX - drag.startX
  if (!isDragging.value) {
    if (Math.abs(distance) < DRAG_THRESHOLD) return
    isDragging.value = true
    isPressed.value = true
    element.setPointerCapture(event.pointerId)
    setSnapping(false)
  }
  const elapsed = event.timeStamp - drag.lastTime
  if (elapsed > 0) {
    drag.speed = 0.6 * (event.clientX - drag.lastX) / elapsed + 0.4 * drag.speed
    drag.lastX = event.clientX
    drag.lastTime = event.timeStamp
  }
  element.scrollLeft = drag.startScroll - distance
}

function endDrag(event: PointerEvent) {
  const element = viewport.value
  if (!element || !drag) return
  const { startScroll, lastTime } = drag
  // Holding still before letting go cancels the momentum.
  const speed = event.timeStamp - lastTime > 80 ? 0 : drag.speed
  drag = undefined

  if (!isDragging.value) {
    settleSoon()
    return
  }
  isDragging.value = false
  isPressed.value = false

  const scroll = element.scrollLeft
  const startStop = findNearestStop(startScroll)
  let stop = findNearestStop(scroll - speed * DRAG_MOMENTUM)
  // A short but clear pull is enough to pass one card.
  const pulled = scroll - startScroll
  const cardWidth = stops.value[1] ?? element.clientWidth
  if (stop === startStop && Math.abs(pulled) > cardWidth * 0.15) {
    stop = Math.min(Math.max(startStop + Math.sign(pulled), 0), stops.value.length - 1)
  }
  goTo(stop)
}

onMounted(() => {
  measure()
  resizeObserver = new ResizeObserver(measure)
  if (viewport.value) resizeObserver.observe(viewport.value)
})

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  stopAnimation()
  clearTimeout(settleTimer)
})
</script>

<template>
  <div ref="carousel" class="carousel">
    <div
      ref="viewport"
      class="carousel__viewport"
      :class="{ 'carousel__viewport--dragging': isDragging }"
      role="region"
      aria-label="Carrossel de drinks, use as setas do teclado para navegar"
      tabindex="0"
      @scroll.passive="handleScroll"
      @wheel.passive="handleWheel"
      @keydown="handleKey"
      @touchstart.passive="stopAnimation"
      @touchend.passive="settleSoon"
      @touchcancel.passive="settleSoon"
      @pointerdown="startDrag"
      @pointermove="moveDrag"
      @pointerup="endDrag"
      @pointercancel="endDrag"
      @dragstart.prevent
    >
      <ul class="carousel__list">
        <li v-for="drink in drinks" :key="drink.id">
          <DrinkCard :drink="drink" />
        </li>
      </ul>
    </div>

    <button
      class="carousel__arrow carousel__arrow--previous"
      type="button"
      aria-label="Drink anterior"
      @click="moveManually(-1)"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 5L7.5 12L14.5 19" /></svg>
    </button>
    <button
      class="carousel__arrow carousel__arrow--next"
      type="button"
      aria-label="Próximo drink"
      @click="moveManually(1)"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 5L16.5 12L9.5 19" /></svg>
    </button>

    <CarouselDots :count="stops.length" :current="currentStop" />
  </div>
</template>

<style scoped>
.carousel {
  position: relative;
  container-type: inline-size;
}

/* Full-bleed scroller: a whole number of cards fills the page container and the next one peeks in. */
.carousel > * {
  --edge: max(var(--gutter), calc((100cqi - 96rem) / 2 + var(--gutter)));
  --gap: 1.25rem;
  --visible-cards: 4;
  --card-width: calc((100cqi - 2 * var(--edge) - (var(--visible-cards) - 1) * var(--gap)) / var(--visible-cards));
}

.carousel__viewport {
  position: relative;
  overflow-x: auto;
  overscroll-behavior-x: contain;
  scroll-padding-inline: var(--edge);
  scroll-snap-type: x mandatory;
  scrollbar-width: none;
  cursor: grab;
  user-select: none;
  -webkit-user-select: none;
}

.carousel__viewport::-webkit-scrollbar {
  display: none;
}

.carousel__viewport--dragging {
  cursor: grabbing;
}

.carousel__viewport:focus-visible {
  outline-offset: -2px;
}

.carousel__list {
  display: flex;
  gap: var(--gap);
  width: max-content;
  padding-inline: var(--edge);
}

.carousel__list li {
  flex: none;
  width: var(--card-width);
  scroll-snap-align: start;
}

/* Centered on the 4:5 photo, straddling the edge of the page container. */
.carousel__arrow {
  --size: 3.25rem;
  position: absolute;
  top: calc(var(--card-width) * 1.25 / 2 - var(--size) / 2);
  display: grid;
  place-items: center;
  width: var(--size);
  height: var(--size);
  padding: 0;
  border: 1px solid rgb(244 236 227 / 40%);
  border-radius: 50%;
  background: var(--ink);
  color: var(--white);
  cursor: pointer;
  transition: background-color 0.25s, border-color 0.25s, color 0.25s;
}

.carousel__arrow--previous {
  left: calc(var(--edge) - var(--size) / 2);
}

.carousel__arrow--next {
  right: calc(var(--edge) - var(--size) / 2);
}

.carousel__arrow svg {
  width: 1.375rem;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.5;
  stroke-linecap: round;
  stroke-linejoin: round;
}

@media (hover: hover) {
  .carousel__arrow:hover {
    border-color: var(--white);
    background: var(--white);
    color: var(--ink);
  }
}

@media (max-width: 1099px) {
  .carousel > * {
    --visible-cards: 3;
  }
}

@media (max-width: 759px) {
  .carousel > * {
    --gap: 1rem;
    --card-width: min(74cqi, 20rem);
  }

  .carousel__arrow {
    --size: 2.75rem;
  }

  .carousel__arrow--previous {
    left: 0.5rem;
  }

  .carousel__arrow--next {
    right: 0.5rem;
  }
}
</style>
