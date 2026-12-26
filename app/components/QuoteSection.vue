<script setup lang="ts">
import { questionMessage } from '~/utils/whatsapp'

const { content: { quote }, getWhatsappUrl } = useLanding()
const { plans } = quote

const picker = useTemplateRef('picker')
const cards = useTemplateRef('cards')

const featuredIndex = Math.max(0, plans.findIndex(plan => plan.isFeatured))
const currentCard = ref(featuredIndex)

let resizeObserver: ResizeObserver | undefined
let isPlaced = false

/** How far each card is from the center of the row, on phones, where the row scrolls sideways. */
function getCardOffsets(): number[] {
  const row = cards.value
  if (!row) return []
  const getCenter = (element: Element) => {
    const { left, width } = element.getBoundingClientRect()
    return left + width / 2
  }
  return [...row.children].map(card => getCenter(card) - getCenter(row))
}

function updateCurrentCard() {
  const distances = getCardOffsets().map(Math.abs)
  currentCard.value = distances.indexOf(Math.min(...distances))
}

/** Scrolls only the row, never the page. */
function showCard(index: number, behavior: ScrollBehavior) {
  const row = cards.value
  // `scrollBy` would count as a swipe, which stops at every card on the way.
  row?.scrollTo({ left: row.scrollLeft + (getCardOffsets()[index] ?? 0), behavior })
}

function selectCard(index: number) {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  showCard(index, reduceMotion ? 'instant' : 'smooth')
}

/** Browsers leave a focused card on the edge when a bit of it is already in sight. */
function followFocus(event: FocusEvent) {
  const target = event.target as HTMLElement
  if (!target.matches(':focus-visible')) return
  selectCard([...cards.value!.children].findIndex(card => card.contains(target)))
}

/** Starts at the featured plan in browsers without `scroll-initial-target`. */
function placeFeaturedCard() {
  const row = cards.value
  if (isPlaced || !row || row.scrollWidth <= row.clientWidth) return
  isPlaced = true
  if (row.scrollLeft === 0) showCard(featuredIndex, 'instant')
  updateCurrentCard()
}

onMounted(() => {
  placeFeaturedCard()
  resizeObserver = new ResizeObserver(placeFeaturedCard)
  if (cards.value) resizeObserver.observe(cards.value)
})

onBeforeUnmount(() => resizeObserver?.disconnect())
</script>

<template>
  <section id="quote" class="section container" aria-labelledby="quote-title">
    <h2 id="quote-title">{{ quote.title }}</h2>
    <ul ref="cards" class="quote__cards" :style="{ '--plan-count': plans.length }" @scroll.passive="updateCurrentCard" @focusin="followFocus">
      <li v-for="plan in plans" :key="plan.id" :class="{ 'quote__card--featured': plan.isFeatured }">
        <PlanCard :plan="plan" @customize="picker?.open()" />
      </li>
    </ul>
    <CarouselDots
      v-if="plans.length > 1"
      class="quote__dots"
      role="group"
      aria-label="Planos"
      :count="plans.length"
      :current="currentCard"
      :labels="plans.map(plan => `Mostrar o plano ${plan.name}`)"
      @select="selectCard"
    />
    <p class="quote__contact">
      Ainda com dúvida?
      <a :href="getWhatsappUrl(questionMessage)" target="_blank" rel="noopener">Fale com a gente no WhatsApp<span class="visually-hidden"> (abre em nova aba)</span></a>
    </p>
    <DrinkPicker ref="picker" />
  </section>
</template>

<style scoped>
/*
 * Each group of bottles is one bottle plus one shelf tall, with a third of it above the card.
 * The featured group is bigger, so the other cards start lower to keep all names and prices in line.
 */
.quote__cards {
  --featured-height: clamp(8rem, 16.5vw, 15.5rem);
  --shelf: 0.32;
  display: grid;
  /* A hidden plan leaves the others with the same width, in the center. */
  grid-template-columns: repeat(var(--plan-count), calc((100% - 2 * 1.25rem) / 3));
  justify-content: center;
  gap: 1.25rem;
  /* Room for the bottles of the first card, which stand right below the title. */
  margin-top: calc(var(--featured-height) * 0.31 + 1.75rem);
}

.quote__cards li {
  --bottle-height: calc(var(--featured-height) * 0.86);
  --stage-height: calc(var(--bottle-height) * 0.88);
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  min-width: 0;
  margin-top: calc(var(--featured-height) * 0.88 - var(--stage-height));
}

.quote__cards .quote__card--featured {
  --bottle-height: var(--featured-height);
}

.quote__contact {
  margin-block: clamp(3rem, 5vw, 4.5rem) -0.625rem;
  color: var(--muted);
  text-align: center;
}

.quote__contact a {
  display: inline-block;
  padding-block: 0.625rem;
  color: var(--white);
  font-weight: 600;
  text-underline-offset: 0.4em;
}

@media (min-width: 760px) {
  .quote__dots {
    display: none;
  }
}

/* One card at a time, swiped sideways, with the edges of its neighbors in sight. */
@media (max-width: 759px) {
  .quote__cards {
    --featured-height: min(49vw, 16rem);
    --card-width: min(82vw, 26rem);
    /* A scroller cuts what leaves its box, so the bottles above the cards need room inside it. */
    --headroom: calc(var(--featured-height) * 0.44 + 2.5rem);
    position: relative;
    display: flex;
    /* Centered, the first card would be out of reach before the start of the row in Chrome. */
    justify-content: flex-start;
    gap: 0.75rem;
    margin: calc(var(--photos-gap) - 2rem) calc(var(--gutter) * -1) 0;
    padding: var(--headroom) calc(50vw - var(--card-width) / 2) 0;
    overflow-x: auto;
    overscroll-behavior-x: contain;
    scroll-snap-type: x mandatory;
    scrollbar-width: none;
  }

  .quote__cards::-webkit-scrollbar {
    display: none;
  }

  /* The same height for all three, whatever the size of the bottles. */
  .quote__cards li {
    --stage-height: calc(var(--featured-height) * 0.88);
    flex: none;
    width: var(--card-width);
    margin-top: 0;
    scroll-snap-align: center;
    scroll-snap-stop: always;
  }

  .quote__cards .quote__card--featured {
    scroll-initial-target: nearest;
  }
}
</style>
