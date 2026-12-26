<script setup lang="ts">
import type { GalleryPhoto } from '#shared/types/content'
import type { MosaicTile } from '~/utils/mosaic'
import { buildMosaic } from '~/utils/mosaic'

const props = defineProps<{ photos: GalleryPhoto[] }>()

const lightbox = useTemplateRef('lightbox')

const { loadLikes } = usePhotoLikes()
onMounted(loadLikes)

const layout = computed(() => {
  const ratios = props.photos.map(photo => photo.image.width / photo.image.height)
  const wide = buildMosaic(ratios, { photosPerRow: 4, crop: 1.4, minRowRatio: 2.6 })
  const narrow = buildMosaic(ratios, { photosPerRow: 2, crop: 1.1, minRowRatio: 1.6 })

  return {
    style: { '--wide-ratio': wide.ratio, '--narrow-ratio': narrow.ratio },
    tiles: props.photos.map((photo, index) => {
      const wideTile = wide.tiles[index]!
      const narrowTile = narrow.tiles[index]!
      const wideSize = `${Math.ceil(wideTile.width * 92)}vw`
      return {
        photo,
        sizes: `(max-width: 759px) ${Math.ceil(narrowTile.width * 92)}vw, ${wideSize}`,
        style: {
          ...toCssVariables('wide', wideTile),
          ...toCssVariables('narrow', narrowTile),
          '--focus': photo.focus,
        },
      }
    }),
  }
})

function toCssVariables(prefix: string, tile: MosaicTile) {
  const toPercentage = (fraction: number) => `${(fraction * 100).toFixed(3)}%`
  return {
    [`--${prefix}-x`]: toPercentage(tile.x),
    [`--${prefix}-y`]: toPercentage(tile.y),
    [`--${prefix}-width`]: toPercentage(tile.width),
    [`--${prefix}-height`]: toPercentage(tile.height),
  }
}
</script>

<template>
  <div class="mosaic">
    <ul class="mosaic__photos" :style="layout.style">
      <li v-for="({ photo, sizes, style }, index) in layout.tiles" :key="photo.id" :style="style">
        <button class="mosaic__photo" type="button" :aria-label="`Ampliar foto: ${photo.alt}`" @click="lightbox?.open(index)">
          <ResponsiveImage :image="photo.image" :alt="photo.alt" :sizes="sizes" />
        </button>
        <p v-if="photo.caption">{{ photo.caption }}</p>
        <PhotoLikeButton class="mosaic__like" :photo="photo" />
      </li>
    </ul>
    <PhotoLightbox ref="lightbox" :photos="photos" />
  </div>
</template>

<style scoped>
.mosaic {
  --gap: 0.75rem;
}

/* Half a gap around each tile makes a full gap between them, and the negative margin hides the outer halves. */
.mosaic__photos {
  position: relative;
  aspect-ratio: var(--wide-ratio);
  margin: calc(var(--gap) / -2);
}

.mosaic li {
  position: absolute;
  top: var(--wide-y);
  left: var(--wide-x);
  width: var(--wide-width);
  height: var(--wide-height);
  padding: calc(var(--gap) / 2);
}

.mosaic__photo {
  position: relative;
  display: block;
  width: 100%;
  height: 100%;
  padding: 0;
  overflow: hidden;
  border: 0;
  border-radius: var(--photo-radius);
  background: var(--panel);
  cursor: zoom-in;
}

/* Drawn over the photo, because the button hides anything outside it. */
.mosaic__photo:focus-visible::after {
  content: '';
  position: absolute;
  inset: 0;
  border: 3px solid var(--white);
  border-radius: inherit;
}

.mosaic__photos :deep(img) {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: var(--focus);
  transition: transform 0.6s;
}

.mosaic__photo:hover :deep(img) {
  transform: scale(1.02);
}

/* Keeps the likes readable over light photos. */
.mosaic li::after {
  content: '';
  position: absolute;
  inset: auto calc(var(--gap) / 2) calc(var(--gap) / 2);
  height: 5rem;
  border-radius: 0 0 var(--photo-radius) var(--photo-radius);
  background: linear-gradient(transparent, rgb(0 0 0 / 60%));
  pointer-events: none;
}

.mosaic__like {
  position: absolute;
  bottom: calc(var(--gap) / 2);
  left: calc(var(--gap) / 2);
  z-index: 2;
}

.mosaic__photos p {
  position: absolute;
  inset: auto calc(var(--gap) / 2) calc(var(--gap) / 2);
  z-index: 1;
  padding: 2.5rem 0.75rem 2.75rem;
  border-radius: 0 0 var(--photo-radius) var(--photo-radius);
  background: linear-gradient(transparent, rgb(0 0 0 / 78%));
  font-size: 0.875rem;
  font-weight: 500;
  line-height: 1.4;
  pointer-events: none;
}

@media (max-width: 759px) {
  .mosaic {
    --gap: 0.5rem;
  }

  .mosaic__photos {
    aspect-ratio: var(--narrow-ratio);
  }

  .mosaic li {
    top: var(--narrow-y);
    left: var(--narrow-x);
    width: var(--narrow-width);
    height: var(--narrow-height);
  }

  .mosaic__photos p {
    padding: 2rem 0.75rem 2.75rem;
    font-size: 0.8125rem;
  }
}
</style>
