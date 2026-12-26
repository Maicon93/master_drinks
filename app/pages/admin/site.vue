<script setup lang="ts">
import { symRoundedOpenInNew } from '@quasar/extras/material-symbols-rounded'
import { useSiteTexts } from '~/admin/useSiteTexts'

definePageMeta({ layout: 'admin', middleware: 'admin' })
useHead({ title: 'Site' })

const tabs = [
  { value: 'hero', label: 'Topo', anchor: '' },
  { value: 'drinks', label: 'Drinks', anchor: '#drinks' },
  { value: 'gallery', label: 'Fotos', anchor: '#events' },
  { value: 'event-types', label: 'Tipos de evento', anchor: '#event-types' },
  { value: 'contact', label: 'Contato e Google', anchor: '' },
]

// The address keeps the tab, so going back from a panel returns to the same place.
const route = useRoute()
const currentTab = computed(() => tabs.find(tab => tab.value === route.query.tab) ?? tabs[0]!)

const tabList = useTemplateRef<HTMLElement>('tabList')
function showCurrentTab() {
  tabList.value?.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'center' })
}
onMounted(showCurrentTab)
watch(currentTab, showCurrentTab, { flush: 'post' })

const { data: site, status, error, refresh } = useSiteTexts()
</script>

<template>
  <div class="admin-page">
    <AdminPageHeader title="Site">
      <QBtn :href="`/${currentTab.anchor}`" target="_blank" rel="noopener" label="Ver no site" :icon="symRoundedOpenInNew" outline color="primary" />
    </AdminPageHeader>

    <nav ref="tabList" class="site-tabs" aria-label="Partes do site">
      <NuxtLink v-for="tab in tabs" :key="tab.value" :to="{ query: { tab: tab.value } }" replace aria-current-value="false" class="site-tabs__tab" :class="{ 'site-tabs__tab--active': tab === currentTab }" :aria-current="tab === currentTab ? 'page' : undefined">
        {{ tab.label }}
      </NuxtLink>
    </nav>

    <AdminLoadState :status="status" :error="error" :has-data="!!site" @retry="refresh()">
      <div v-if="site" class="admin-stack">
        <AdminSiteTextCard v-if="currentTab.value === 'hero'" section="hero" :site="site" />
        <AdminSiteDrinks v-else-if="currentTab.value === 'drinks'" :site="site" />
        <AdminSiteGallery v-else-if="currentTab.value === 'gallery'" :site="site" />
        <AdminSiteEventTypes v-else-if="currentTab.value === 'event-types'" :site="site" />
        <template v-else>
          <AdminSiteTextCard section="contact" :site="site" />
          <AdminSiteTextCard section="seo" :site="site" />
        </template>
        <p class="admin-hint">O que você salva aparece no site na hora. O título e o preço dos pacotes ficam em <NuxtLink to="/admin/packages">Pacotes</NuxtLink>.</p>
      </div>
    </AdminLoadState>
    <AdminSiteTextPanel :site="site" />
  </div>
</template>

<style scoped>
.site-tabs {
  display: flex;
  gap: 0.25rem;
  margin-bottom: 1rem;
  overflow-x: auto;
  scrollbar-width: none;
  border-bottom: 1px solid var(--admin-line);
}

.site-tabs__tab {
  flex: none;
  padding: 0.625rem 0.875rem;
  border-bottom: 3px solid transparent;
  color: var(--admin-muted);
  font-weight: 600;
  text-decoration: none;
}

.site-tabs__tab:hover {
  color: var(--admin-text);
}

.site-tabs__tab--active {
  border-color: var(--q-primary);
  color: var(--admin-text);
}

.site-tabs__tab:focus-visible {
  outline: 2px solid var(--q-primary);
  outline-offset: -2px;
}

.admin-hint a {
  color: var(--admin-text);
  font-weight: 600;
}

@media (max-width: 699px) {
  .site-tabs {
    margin-inline: -1rem;
    padding-inline: 0.5rem;
  }
}
</style>
