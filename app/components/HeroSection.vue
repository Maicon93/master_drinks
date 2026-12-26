<script setup lang="ts">
import { getImageSources } from '#shared/utils/images'
import { quoteMessage } from '~/utils/whatsapp'

const { content: { hero, quote }, getWhatsappUrl } = useLanding()

const { image, alt, focus } = hero.photo
const sources = getImageSources(image)
/** The layout is tuned to the photo that comes with the site. Any other gets a dark side for the text. */
const isOwnPhoto = image.path === null
const buttonLink = quote.plans.length ? '#quote' : getWhatsappUrl(quoteMessage)

// The image covers a box taller than its own ratio, so its width depends on the height.
const sizes = '(max-width: 759px) min(100svh, 217vw), min(2688px, max(100vw, min(178svh, 125vw)))'
</script>

<template>
  <section class="hero" :class="{ 'hero--own-photo': isOwnPhoto }" :style="{ '--focus': focus }" aria-labelledby="hero-title">
    <picture class="hero__picture">
      <source v-if="sources.avif" type="image/avif" :srcset="sources.avif" :sizes="sizes">
      <img
        :src="sources.fallback"
        :srcset="sources.srcset"
        :sizes="sizes"
        :alt="alt"
        :width="image.width"
        :height="image.height"
        fetchpriority="high"
      >
    </picture>

    <div class="hero__content container">
      <h1 id="hero-title">{{ hero.title }}</h1>
      <p class="hero__text">{{ hero.text }}</p>
      <a class="button" :href="buttonLink">{{ hero.buttonLabel }}</a>
    </div>
  </section>
</template>

<style scoped>
/*
 * The photo fills the whole section with the text over its dark left side.
 * The section stops growing when the drinks, which take 76.6% of its height in width, would reach the title.
 * The photo is also capped by its 2688 x 1512 original, so it never gets blurry.
 */
.hero {
  --photo-width: min(100vw, 2560px);
  --title-size: min(6vw, 7rem);
  --title-end: calc(max(0px, (var(--photo-width) - 96rem) / 2) + var(--gutter) + 5.6 * var(--title-size));
  --clear-height: calc((0.975 * var(--photo-width) - var(--title-end) - 3rem) / 0.766);
  --hero-height: max(34rem, min(100svh, var(--clear-height), 1504px));
  position: relative;
  display: flex;
  align-items: center;
  min-height: var(--hero-height);
  overflow: hidden;
}

/* Lighten lets the page background show through the black of the photo, so its edges disappear. */
.hero__picture {
  position: absolute;
  inset: 0;
  z-index: -1;
  max-width: 2560px;
  margin-inline: auto;
  mix-blend-mode: lighten;
}

/*
 * The photo is 16:9 and its last glass ends at 93.6% of the width (1.664 times the height).
 * The horizontal offset keeps that glass next to the right edge of the screen.
 */
.hero__picture img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: min(0px, 0.975 * var(--photo-width) - 1.664 * var(--hero-height)) 50%;
  mask-image: linear-gradient(#000 78%, transparent);
}

.hero__content {
  padding-block: calc(var(--header-height) + 1rem) 4rem;
}

.hero h1 {
  max-width: 6.5em;
  font-size: var(--title-size);
  line-height: 0.98;
  letter-spacing: -0.025em;
  text-wrap: wrap;
  overflow-wrap: break-word;
}

.hero__text {
  max-width: min(29rem, 36vw);
  margin-block: 1.75rem 2.5rem;
  font-size: clamp(1rem, 1.25vw, 1.125rem);
  text-wrap: pretty;
}

/* Beyond the photo width, its sides fade into the page. */
@media (min-width: 2561px) {
  .hero__picture img {
    mask-image: linear-gradient(#000 78%, transparent), linear-gradient(to right, transparent, #000 12%, #000 88%, transparent);
    mask-composite: intersect;
  }
}

/* Phones have no free area beside the drinks, so the text goes right below them. */
@media (max-width: 759px) {
  .hero {
    --photo-height: min(56svh, 122vw);
    min-height: 0;
  }

  .hero__picture {
    bottom: auto;
    height: var(--photo-height);
  }

  .hero__picture img {
    object-position: 91.5% 50%;
    mask-image: linear-gradient(#000 70%, transparent);
  }

  .hero__content {
    padding-block: calc(0.92 * var(--photo-height)) 1rem;
  }

  .hero h1 {
    font-size: clamp(2.5rem, 12vw, 4.5rem);
  }

  .hero__text {
    max-width: 29rem;
    margin-block: 1rem 1.5rem;
    font-size: 1rem;
  }
}

/* Any photo keeps its own light, with the side of the text darkened to keep it readable. */
.hero--own-photo .hero__picture {
  mix-blend-mode: normal;
}

.hero--own-photo .hero__picture img {
  object-position: var(--focus);
}

@media (min-width: 760px) {
  .hero--own-photo .hero__picture::after {
    content: '';
    position: absolute;
    inset: 0;
    background: linear-gradient(to right, rgb(8 7 7 / 92%), rgb(8 7 7 / 72%) 35%, transparent 72%), linear-gradient(rgb(8 7 7 / 65%), transparent 22%);
  }
}

@media (max-width: 599px) {
  .hero .button {
    width: 100%;
  }
}
</style>
