<script setup lang="ts" generic="Item extends { id: string }">
import { symRoundedArrowBack, symRoundedArrowDownward, symRoundedArrowForward, symRoundedArrowUpward, symRoundedDragIndicator } from '@quasar/extras/material-symbols-rounded'

/** A list, or a grid of cards, put in order by dragging the handle, with its arrow keys or with the two buttons. */
const props = withDefaults(defineProps<{
  items: Item[]
  getName: (item: Item) => string
  layout?: 'list' | 'grid'
}>(), { layout: 'list' })
const emit = defineEmits<{ reorder: [ids: string[]] }>()

/** Distance from the edge, in pixels, where dragging also scrolls. */
const SCROLL_EDGE = 70
const SCROLL_STEP = 12

const list = useTemplateRef<HTMLElement>('list')
const announcement = ref('')
const draggedId = ref<string | null>(null)
/** Follows the pointer while dragging. The elements stay where they are in the page and only change their `order`. */
const order = ref<string[]>([])
watch(() => props.items, items => order.value = items.map(item => item.id), { immediate: true })

const icons = computed(() => props.layout === 'grid'
  ? { previous: symRoundedArrowBack, next: symRoundedArrowForward }
  : { previous: symRoundedArrowUpward, next: symRoundedArrowDownward })

function moveTo(id: string, index: number) {
  const ids = order.value.filter(other => other !== id)
  ids.splice(index, 0, id)
  order.value = ids
}

function announce(item: Item) {
  announcement.value = `${props.getName(item)}: posição ${order.value.indexOf(item.id) + 1} de ${order.value.length}`
}

async function step(item: Item, direction: -1 | 1) {
  const index = order.value.indexOf(item.id) + direction
  if (index < 0 || index >= order.value.length) return
  const focused = document.activeElement as HTMLElement | null
  moveTo(item.id, index)
  announce(item)
  emit('reorder', order.value)
  // Moving an element in the page takes the focus away from it.
  await nextTick()
  focused?.focus()
}

function handleKeys(event: KeyboardEvent, item: Item) {
  const direction = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 }[event.key] as -1 | 1 | undefined
  if (!direction) return
  event.preventDefault()
  step(item, direction)
}

function findScroller(element: HTMLElement): HTMLElement {
  for (let parent = element.parentElement; parent; parent = parent.parentElement) {
    if (/auto|scroll/.test(getComputedStyle(parent).overflowY)) return parent
  }
  return document.documentElement
}

function startDrag(event: PointerEvent, item: Item) {
  const element = list.value
  if (!element || event.button !== 0) return
  event.preventDefault()
  ;(event.currentTarget as HTMLElement).focus()

  const box = element.getBoundingClientRect()
  // Places of the items, from the corner of the list, so they stay right while it scrolls.
  const slots = [...element.children].map((child) => {
    const { left, top, width, height } = child.getBoundingClientRect()
    return { x: left - box.left + width / 2, y: top - box.top + height / 2 }
  })
  const initial = order.value.join()
  const scroller = findScroller(element)
  let pointer = { x: event.clientX, y: event.clientY }
  let frame = 0
  draggedId.value = item.id

  function update() {
    const { left, top } = element!.getBoundingClientRect()
    const distances = slots.map(slot => Math.hypot(props.layout === 'grid' ? slot.x - (pointer.x - left) : 0, slot.y - (pointer.y - top)))
    const target = distances.indexOf(Math.min(...distances))
    if (order.value.indexOf(item.id) !== target) moveTo(item.id, target)
  }

  function scroll() {
    const bounds = scroller === document.documentElement ? { top: 0, bottom: window.innerHeight } : scroller.getBoundingClientRect()
    const direction = pointer.y < bounds.top + SCROLL_EDGE ? -1 : pointer.y > bounds.bottom - SCROLL_EDGE ? 1 : 0
    if (direction) {
      scroller.scrollTop += direction * SCROLL_STEP
      update()
    }
    frame = requestAnimationFrame(scroll)
  }

  const listeners = new AbortController()
  const { signal } = listeners
  function finish(isDropped: boolean) {
    listeners.abort()
    cancelAnimationFrame(frame)
    draggedId.value = null
    if (!isDropped) {
      order.value = props.items.map(other => other.id)
    }
    else if (order.value.join() !== initial) {
      announce(item)
      emit('reorder', order.value)
    }
  }

  window.addEventListener('pointermove', (moved) => {
    pointer = { x: moved.clientX, y: moved.clientY }
    update()
  }, { signal })
  window.addEventListener('pointerup', () => finish(true), { signal })
  window.addEventListener('pointercancel', () => finish(false), { signal })
  window.addEventListener('keydown', (pressed) => {
    if (pressed.key !== 'Escape') return
    pressed.stopPropagation()
    finish(false)
  }, { signal, capture: true })
  frame = requestAnimationFrame(scroll)
}
</script>

<template>
  <div>
    <ul ref="list" class="sortable" :class="`sortable--${layout}`">
      <li
        v-for="item in items"
        :key="item.id"
        class="sortable__item"
        :class="{ 'sortable__item--dragged': item.id === draggedId }"
        :style="{ order: order.indexOf(item.id) }"
      >
        <button
          type="button"
          class="sortable__handle"
          :aria-label="`Arrastar ${getName(item)}. Ou use as setas do teclado para mudar a posição`"
          title="Arraste para mudar a posição"
          @pointerdown="startDrag($event, item)"
          @keydown="handleKeys($event, item)"
        >
          <QIcon :name="symRoundedDragIndicator" size="20px" />
        </button>
        <div class="sortable__content"><slot :item="item" /></div>
        <div class="sortable__buttons">
          <QBtn :icon="icons.previous" flat round size="sm" :aria-label="`Mover ${getName(item)} para antes`" :aria-disabled="order[0] === item.id" @click="step(item, -1)" />
          <QBtn :icon="icons.next" flat round size="sm" :aria-label="`Mover ${getName(item)} para depois`" :aria-disabled="order.at(-1) === item.id" @click="step(item, 1)" />
        </div>
      </li>
    </ul>
    <p class="admin-visually-hidden" aria-live="assertive">{{ announcement }}</p>
  </div>
</template>

<style scoped>
.sortable {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  margin: 0;
  padding: 0;
  list-style: none;
}

.sortable__item {
  position: relative;
  display: flex;
  align-items: center;
  min-width: 0;
  background: var(--admin-surface);
}

.sortable--list .sortable__item::before {
  content: '';
  position: absolute;
  inset: 0 0 auto;
  border-top: 1px solid var(--admin-line);
}

.sortable__item--dragged {
  z-index: 1;
  border-radius: 8px;
  box-shadow: 0 6px 20px rgb(0 0 0 / 22%);
}

.sortable__content {
  flex: 1;
  min-width: 0;
}

.sortable__handle {
  flex: none;
  display: grid;
  place-items: center;
  width: 2.25rem;
  height: 2.75rem;
  padding: 0;
  border: 0;
  border-radius: 6px;
  background: none;
  color: var(--admin-muted);
  cursor: grab;
  touch-action: none;
}

.sortable__handle:hover {
  color: var(--admin-text);
}

.sortable__handle:focus-visible {
  outline: 2px solid var(--q-primary);
  outline-offset: -2px;
}

.sortable__item--dragged .sortable__handle {
  cursor: grabbing;
}

.sortable__buttons {
  flex: none;
  display: flex;
  color: var(--admin-muted);
}

.sortable__buttons [aria-disabled='true'] {
  opacity: 0.3;
}

/* Cards, with the controls in a bar below each one. */
.sortable--grid {
  grid-template-columns: repeat(auto-fill, minmax(13rem, 1fr));
  gap: 0.875rem;
}

.sortable--grid .sortable__item {
  flex-wrap: wrap;
  align-content: space-between;
  border: 1px solid var(--admin-line);
  border-radius: 10px;
  overflow: hidden;
}

.sortable--grid .sortable__content {
  flex: none;
  order: -1;
  width: 100%;
}

.sortable--grid .sortable__buttons {
  margin-left: auto;
}

@media (max-width: 699px) {
  .sortable--grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.625rem;
  }
}
</style>
