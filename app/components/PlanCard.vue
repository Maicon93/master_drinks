<script setup lang="ts">
import type { Plan } from '#shared/types/content'
import { formatGuestLimit, formatHourLimit } from '~/utils/planLimits'
import { formatPrice } from '~/utils/price'
import { buildPlanMessage } from '~/utils/whatsapp'

defineProps<{ plan: Plan }>()
/** The client wants to pick the drinks of the custom plan. */
defineEmits<{ customize: [] }>()

const { content, getWhatsappUrl } = useLanding()
/** The picture has room for three rows of five. */
const pictureDrinks = content.drinks.items.slice(0, 15)
</script>

<template>
  <article class="plan" :class="{ 'plan--featured': plan.isFeatured }">
    <div class="plan__stage">
      <div v-if="plan.isCustom" class="plan__menu" aria-hidden="true">
        <DrinkThumbnail v-for="drink in pictureDrinks" :key="drink.id" class="plan__menu-drink" :drink="drink" />
      </div>
      <BottleGroup v-else-if="plan.bottles.length" :bottles="plan.bottles" />
      <GlassIllustration v-else type="martini" class="plan__glass" />
    </div>

    <h3>{{ plan.name }}</h3>
    <span class="plan__divider" aria-hidden="true" />
    <p class="plan__price display" :class="{ 'plan__price--text': plan.price === null }">
      {{ plan.price === null ? 'Sob consulta' : formatPrice(plan.price) }}
    </p>
    <p v-if="plan.maxGuests" class="plan__limit">{{ formatGuestLimit(plan.maxGuests) }}</p>
    <p v-if="plan.maxHours" class="plan__limit">{{ formatHourLimit(plan.maxHours) }}</p>

    <p v-if="plan.description" class="plan__description">{{ plan.description }}</p>
    <ul v-if="plan.items.length" class="plan__items">
      <li v-for="(item, index) in plan.items" :key="index">{{ item }}</li>
    </ul>

    <div class="plan__footer">
      <div v-if="plan.courtesy" class="plan__courtesy">
        <BottlePhoto v-if="plan.courtesy.bottle" class="plan__courtesy-bottle" :bottle="plan.courtesy.bottle" aria-hidden="true" />
        <p><strong>Cortesia:</strong> {{ plan.courtesy.text }}</p>
      </div>
      <button v-if="plan.isCustom" class="button plan__button" type="button" aria-haspopup="dialog" @click="$emit('customize')">
        Montar o menu
      </button>
      <a v-else class="button plan__button" :href="getWhatsappUrl(buildPlanMessage(plan))" target="_blank" rel="noopener">
        Escolher<span class="visually-hidden"> o plano {{ plan.name }} no WhatsApp (abre em nova aba)</span>
      </a>
    </div>
  </article>
</template>

<style scoped>
/* Set like a printed cocktail menu, echoing the artwork of the drink photos. */
.plan {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 0 clamp(1.25rem, 2vw, 2rem) 1.75rem;
  border: 1px solid var(--line);
  border-radius: var(--photo-radius);
  background: var(--panel);
  text-align: center;
}

.plan--featured {
  border-color: var(--white);
  background: rgb(255 240 222 / 11%);
}

/* Pictures above the name. The parent sets --stage-height, equal to two thirds of the group of bottles. */
.plan__stage {
  display: flex;
  align-items: flex-end;
  justify-content: center;
  width: 100%;
  height: var(--stage-height);
  margin-bottom: 1.5rem;
}

/* A plan without bottles, in the same drawing as a drink without a photo. */
.plan__glass {
  height: 82%;
  opacity: 0.7;
}

/* Drinks of the menu, in five columns and up to three rows. */
.plan__menu {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 0.625rem;
  width: min(100%, var(--stage-height) * 1.4);
}

.plan__menu .plan__menu-drink {
  width: 100%;
  border-radius: 50%;
}

.plan h3 {
  font-size: 2rem;
}

/* Same dash, dot, dash used in the photo artwork. */
.plan__divider {
  flex: none;
  width: 5.5rem;
  height: 5px;
  margin-block: 1rem 1.25rem;
  background:
    radial-gradient(circle, currentColor 2px, transparent 2.5px) center / 5px 5px no-repeat,
    linear-gradient(to right, transparent, currentColor 42%, transparent 42%, transparent 58%, currentColor 58%, transparent) center / 100% 1px no-repeat;
}

.plan__price {
  font-family: var(--font-display);
  font-size: clamp(2.5rem, 3.6vw, 3.25rem);
  margin-bottom: 0.375rem;
  line-height: 1.1;
  white-space: nowrap;
}

.plan__price--text {
  font-size: clamp(1.875rem, 2.7vw, 2.5rem);
}

.plan__limit {
  color: var(--muted);
  font-size: 0.9375rem;
}

.plan__items {
  display: grid;
  gap: 0.375rem;
  margin-top: 1.5rem;
}

.plan__description {
  max-width: 19rem;
  margin-block: auto;
  padding-top: 1.75rem;
}

.plan__footer {
  width: 100%;
  margin-top: auto;
  padding-top: 1.75rem;
}

.plan__courtesy {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 1rem;
  margin-bottom: 1.25rem;
  padding-top: 1rem;
  border-top: 1px solid var(--line);
  font-size: 0.9375rem;
  line-height: 1.5;
  text-align: left;
  text-wrap: balance;
}

.plan__courtesy p {
  max-width: 13rem;
}

.plan__courtesy-bottle {
  height: 6rem;
  /* Rises over the line, like the bottles at the top of the card. */
  margin-top: -2.75rem;
}

.plan__courtesy strong {
  font-weight: 600;
}

.plan__button {
  width: 100%;
  padding-inline: 1rem;
}

.plan:not(.plan--featured) .plan__button {
  border-color: var(--muted);
  background: transparent;
  color: var(--white);
}

.plan:not(.plan--featured) .plan__button:hover {
  border-color: var(--white);
  background: var(--white);
  color: var(--ink);
}
</style>
