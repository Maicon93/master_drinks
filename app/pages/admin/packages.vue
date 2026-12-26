<script setup lang="ts">
import type { AdminPlan } from '#shared/types/admin'
import { symRoundedOpenInNew } from '@quasar/extras/material-symbols-rounded'
import { formatDuration } from '#shared/utils/dates'
import { formatGuestLimit } from '~/utils/planLimits'
import { formatPrice } from '~/utils/price'
import { pickByIds } from '~/admin/pickByIds'
import { useSidePanel } from '~/admin/useSidePanel'
import { useSiteTexts } from '~/admin/useSiteTexts'

definePageMeta({ layout: 'admin', middleware: 'admin' })
useHead({ title: 'Pacotes' })

const { getPanelLocation } = useSidePanel('edit')
const { data: plans, status, error, refresh } = useFetch('/api/admin/plans', { lazy: true })
const { data: beverages, status: beveragesStatus, error: beveragesError, refresh: refreshBeverages } = useFetch('/api/admin/beverages', { lazy: true })
const { data: site, status: siteStatus, error: siteError, refresh: refreshSite } = useSiteTexts()

const isReady = computed(() => !!plans.value && !!beverages.value && !!site.value)
const pageStatus = computed(() => [status, beveragesStatus, siteStatus].some(({ value }) => value === 'error') ? 'error' : status.value)

function retry() {
  refresh()
  refreshBeverages()
  refreshSite()
}

function getBottles(plan: AdminPlan) {
  return pickByIds(beverages.value ?? [], plan.beverageIds)
}

function getLimits({ maxGuests, maxHours }: AdminPlan) {
  return [maxGuests && formatGuestLimit(maxGuests), maxHours && formatDuration(maxHours * 60)].filter(Boolean).join(' · ')
}
</script>

<template>
  <div class="admin-page">
    <AdminPageHeader title="Pacotes">
      <QBtn href="/#quote" target="_blank" rel="noopener" label="Ver no site" :icon="symRoundedOpenInNew" outline color="primary" />
    </AdminPageHeader>

    <AdminLoadState :status="pageStatus" :error="error ?? beveragesError ?? siteError" :has-data="isReady" @retry="retry">
      <div v-if="plans && beverages && site" class="admin-stack">
        <ul class="packages">
          <li v-for="plan in plans" :key="plan.id">
            <NuxtLink :to="getPanelLocation(plan.id)" aria-current-value="false" class="packages__card" :class="{ 'packages__card--hidden': plan.isHidden }">
              <span class="packages__header">
                <strong class="packages__name">{{ plan.name }}</strong>
                <span v-if="plan.isFeatured" class="admin-badge">Destaque</span>
                <span v-if="plan.isHidden" class="admin-badge admin-badge--warning">Oculto no site</span>
              </span>
              <span class="packages__price">{{ plan.priceCents === null ? 'Sob consulta' : formatPrice(plan.priceCents) }}</span>
              <span class="admin-muted packages__limits">{{ getLimits(plan) || 'Sem limite definido' }}</span>
              <span v-if="plan.isCustom" class="packages__note">O cliente monta o menu com os {{ site.drinkCount }} drinks da carta.</span>
              <span v-else-if="getBottles(plan).length" class="packages__bottles">
                <AdminImageThumb v-for="beverage in getBottles(plan)" :key="beverage.id" :image="beverage.bottle.image" fit="contain" class="packages__bottle" :title="beverage.name" />
              </span>
              <span v-else class="packages__note">Nenhuma bebida escolhida.</span>
              <span class="packages__edit">Editar pacote</span>
            </NuxtLink>
          </li>
        </ul>
        <AdminSiteTextCard section="quote" :site="site" />
      </div>
    </AdminLoadState>

    <AdminItemPanel v-slot="{ item, close }" :items="isReady ? plans : null" new-title="Pacote" edit-title="Editar pacote">
      <AdminPlanForm v-if="item" :key="item.id" :plan="item" :beverages="beverages ?? []" :drink-count="site?.drinkCount ?? 0" @close="close" />
    </AdminItemPanel>
    <AdminSiteTextPanel :site="site" />
  </div>
</template>

<style scoped>
.packages {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 1rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.packages__card {
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: 1.25rem;
  border: 1px solid var(--admin-line);
  border-radius: 12px;
  background: var(--admin-surface);
  color: inherit;
  text-decoration: none;
  transition: border-color 0.15s;
}

.packages__card:hover {
  border-color: var(--admin-control-line-hover);
}

.packages__card:focus-visible {
  outline: 2px solid var(--q-primary);
  outline-offset: 2px;
}

.packages__card--hidden :is(.packages__price, .packages__name, .packages__bottles) {
  opacity: 0.55;
}

.packages__header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.25rem 0.5rem;
  min-height: 1.5rem;
}

.packages__name {
  font-size: 1.0625rem;
  font-weight: 650;
  overflow-wrap: anywhere;
}

.packages__price {
  margin-top: 0.25rem;
  font-size: 1.625rem;
  font-weight: 650;
  line-height: 1.3;
}

.packages__limits {
  font-size: 0.875rem;
}

.packages__bottles {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem;
  margin-top: 1rem;
}

.packages__bottle {
  width: 2.25rem;
  height: 3.25rem;
  padding: 0.25rem;
}

.packages__note {
  margin-top: 1rem;
  color: var(--admin-muted);
  font-size: 0.875rem;
}

.packages__edit {
  margin-top: auto;
  padding-top: 1.25rem;
  font-size: 0.875rem;
  font-weight: 600;
  text-decoration: underline;
  text-underline-offset: 0.25em;
}

@media (max-width: 999px) {
  .packages {
    grid-template-columns: minmax(0, 1fr);
    gap: 0.75rem;
  }
}
</style>
