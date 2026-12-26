<script setup lang="ts">
import type { SiteSection } from '#shared/schemas/content'
import type { AdminSite } from '#shared/types/admin'
import { formatFocus } from '#shared/utils/images'
import { siteSections } from '~/admin/siteSections'
import { useSidePanel } from '~/admin/useSidePanel'

/** Current texts of a part of the site, which open in the side panel to be edited. */
const props = defineProps<{ section: SiteSection, site: AdminSite }>()

const { getPanelLocation } = useSidePanel('section')
const info = computed(() => siteSections[props.section])
const image = computed(() => props.section === 'hero' ? props.site.heroImage : null)
</script>

<template>
  <QCard class="admin-card site-text" :class="{ 'site-text--with-image': image }">
    <AdminImageThumb v-if="image" :image="image" :focus="formatFocus(site.texts.hero)" class="site-text__image" />
    <div class="site-text__body">
      <h2 class="admin-subtitle">{{ info.title }}</h2>
      <dl>
        <div v-for="row in info.getRows(site)" :key="row.label"><dt>{{ row.label }}</dt><dd>{{ row.value }}</dd></div>
      </dl>
    </div>
    <QBtn :to="getPanelLocation(section)" label="Editar" outline color="primary" :aria-label="`Editar: ${info.title}`" class="site-text__edit" />
  </QCard>
</template>

<style scoped>
.site-text {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 1rem 1.5rem;
  align-items: start;
  padding: 1.25rem;
}

.site-text--with-image {
  grid-template-columns: 22rem minmax(0, 1fr) auto;
}

.site-text__image {
  aspect-ratio: 16 / 9;
  border-radius: 8px;
}

.site-text dl {
  display: grid;
  gap: 0.375rem;
  margin: 0.625rem 0 0;
}

.site-text dl > div {
  display: grid;
  grid-template-columns: 5.5rem minmax(0, 1fr);
  gap: 0.75rem;
}

.site-text dt {
  color: var(--admin-muted);
  font-size: 0.875rem;
  line-height: 1.5rem;
}

.site-text dd {
  max-width: 44rem;
  margin: 0;
  line-height: 1.5rem;
  overflow-wrap: anywhere;
}

@media (max-width: 999px) {
  .site-text--with-image {
    grid-template-columns: minmax(0, 1fr) auto;
  }

  .site-text__image {
    grid-column: 1 / -1;
  }
}

@media (max-width: 699px) {
  .site-text {
    grid-template-columns: minmax(0, 1fr);
    padding: 1rem;
  }

  .site-text dl > div {
    grid-template-columns: minmax(0, 1fr);
    gap: 0;
  }

  .site-text dt {
    font-size: 0.8125rem;
  }

  .site-text__edit {
    justify-self: start;
  }
}
</style>
