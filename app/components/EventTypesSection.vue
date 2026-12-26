<script setup lang="ts">
import { splitIntoRows } from '~/utils/mosaic'
import { buildEventMessage } from '~/utils/whatsapp'

const { content: { eventTypes }, getWhatsappUrl } = useLanding()

/** Rows of up to four cards. All rows are as tall as one of four cards, so shorter ones get wider cards. */
const cards = splitIntoRows(eventTypes.items, 4).flatMap(row => row.map((type) => {
  const ratio = 3 / row.length
  const { width, height } = type.photo.image
  // A photo wider than the card is cropped on the sides, so it needs a file wider than the card.
  const scale = Math.max(1, width / height / ratio)
  const narrowScale = Math.max(1, width / height / (3 / 4))
  return {
    ...type,
    sizes: `(max-width: 1099px) ${Math.ceil(45 * narrowScale)}vw, ${Math.ceil(88 / row.length * scale)}vw`,
    style: { '--focus': type.photo.focus, '--ratio': ratio, '--span': 12 / row.length },
  }
}))
</script>

<template>
  <section id="event-types" class="section container" aria-labelledby="event-types-title">
    <h2 id="event-types-title">{{ eventTypes.title }}</h2>
    <ul class="event-types">
      <li v-for="{ id, name, inMessage, photo, sizes, style } in cards" :key="id" class="event-type" :style="style">
        <ResponsiveImage :image="photo.image" :alt="photo.alt" :sizes="sizes" />
        <a :href="getWhatsappUrl(buildEventMessage(inMessage))" target="_blank" rel="noopener">
          {{ name }}<span class="visually-hidden">: pedir orçamento no WhatsApp (abre em nova aba)</span>
        </a>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.event-types {
  display: grid;
  grid-template-columns: repeat(12, 1fr);
  gap: 1.25rem;
  margin-top: var(--photos-gap);
}

.event-type {
  position: relative;
  grid-column: span var(--span);
  aspect-ratio: var(--ratio);
  overflow: hidden;
  border-radius: var(--photo-radius);
  background: var(--panel);
}

.event-type :deep(img) {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: var(--focus);
}

/* Covers the whole card, so any point of the photo can be clicked. */
.event-type a {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: flex-end;
  padding: clamp(0.875rem, 1.6vw, 1.5rem);
  border-radius: inherit;
  background: linear-gradient(transparent 50%, rgb(0 0 0 / 45%) 72%, rgb(0 0 0 / 85%));
  color: var(--white);
  font: 400 clamp(1.25rem, 2vw, 1.875rem) / 1.1 var(--font-display);
  font-variation-settings: 'opsz' 26;
  text-decoration: none;
}

/* Inside the card, which hides anything outside it. */
.event-type a:focus-visible {
  outline: 3px solid var(--white);
  outline-offset: -3px;
}

/* Drawn over the photo, so the zoom never covers it. */
.event-type::after {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
  box-shadow: inset 0 0 0 1px rgb(244 236 227 / 60%);
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.3s;
}

/* Only with a mouse: on touch screens the hover would stay after the tap. */
@media (hover: hover) {
  .event-type:hover::after {
    opacity: 1;
  }
}

@media (hover: hover) and (prefers-reduced-motion: no-preference) {
  .event-type :deep(img) {
    transition: transform 0.6s;
  }

  .event-type:hover :deep(img) {
    transform: scale(1.03);
  }
}

@media (max-width: 1099px) {
  .event-types {
    grid-template-columns: 1fr 1fr;
  }

  .event-type {
    grid-column: auto;
    aspect-ratio: 3 / 4;
  }

  /* The last of an odd number fills its row. */
  .event-type:last-child:nth-child(odd) {
    grid-column: 1 / -1;
    aspect-ratio: 3 / 2;
  }
}

@media (max-width: 759px) {
  .event-types {
    gap: 0.75rem;
  }
}
</style>
