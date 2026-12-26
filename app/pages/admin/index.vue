<script setup lang="ts">
import { symRoundedAdd } from '@quasar/extras/material-symbols-rounded'
import { monthNames } from '#shared/utils/dates'
import { formatMoney, sumCents } from '#shared/utils/money'
import { NEW_EVENT, useEventPanel } from '~/admin/useEventPanel'

definePageMeta({ layout: 'admin', middleware: 'admin' })
useHead({ title: 'Início' })

const { getPanelLocation } = useEventPanel()
const year = ref<number>()
const { data, status, error, refresh } = useFetch('/api/admin/dashboard', { query: { year }, lazy: true })

const totals = computed(() => {
  const months = data.value?.months ?? []
  return {
    events: months.reduce((total, month) => total + month.eventCount, 0),
    gross: sumCents(months.map(month => month.grossCents)),
    costs: sumCents(months.map(month => month.costsCents)),
    profit: sumCents(months.map(month => month.profitCents)),
  }
})
const activeMonths = computed(() => data.value?.months.filter(month => month.eventCount) ?? [])
</script>

<template>
  <div class="admin-page">
    <AdminPageHeader title="Início">
      <QBtn :to="getPanelLocation(NEW_EVENT)" label="Novo evento" :icon="symRoundedAdd" unelevated color="primary" />
    </AdminPageHeader>

    <AdminLoadState :status="status" :error="error" :has-data="!!data" @retry="refresh()">
      <div v-if="data" class="admin-stack">
        <QCard class="admin-card">
          <div class="dashboard__card-header">
            <h2 class="admin-subtitle">Próximos eventos</h2>
            <NuxtLink to="/admin/events" class="dashboard__link">Ver agenda</NuxtLink>
          </div>
          <AdminEventList v-if="data.upcoming.length" :events="data.upcoming" />
          <p v-else class="dashboard__empty admin-muted">Nenhum evento marcado daqui para frente.</p>
          <p class="dashboard__month">
            {{ data.currentMonthEventCount === 1 ? '1 evento' : `${data.currentMonthEventCount} eventos` }} neste mês
          </p>
        </QCard>

        <QCard class="admin-card dashboard__year">
          <div class="dashboard__year-header">
            <h2 class="admin-subtitle">Resultado do ano</h2>
            <QSelect :model-value="data.year" :options="data.years" aria-label="Ano" outlined dense options-dense class="dashboard__select" @update:model-value="year = $event" />
          </div>

          <dl class="dashboard__totals">
            <div><dt>Eventos</dt><dd>{{ totals.events }}</dd></div>
            <div><dt>Valor bruto</dt><dd>{{ formatMoney(totals.gross) }}</dd></div>
            <div><dt>Custos</dt><dd>{{ formatMoney(totals.costs) }}</dd></div>
            <div><dt>Lucro</dt><dd :class="{ 'text-negative': totals.profit < 0 }">{{ formatMoney(totals.profit) }}</dd></div>
          </dl>
          <p v-if="data.eventsWithoutAmount" class="dashboard__note">
            {{ data.eventsWithoutAmount === 1 ? '1 evento ainda está sem valor e conta' : `${data.eventsWithoutAmount} eventos ainda estão sem valor e contam` }} como zero.
          </p>

          <template v-if="activeMonths.length">
            <AdminMonthlyChart :months="data.months" />
            <div class="dashboard__table">
              <table class="admin-number">
                <caption class="admin-visually-hidden">Resultado por mês de {{ data.year }}</caption>
                <thead>
                  <tr><th scope="col">Mês</th><th scope="col">Eventos</th><th scope="col">Bruto</th><th scope="col">Custos</th><th scope="col">Lucro</th></tr>
                </thead>
                <tbody>
                  <tr v-for="month in activeMonths" :key="month.month">
                    <th scope="row">{{ monthNames[month.month - 1] }}</th>
                    <td>{{ month.eventCount }}</td>
                    <td>{{ formatMoney(month.grossCents) }}</td>
                    <td>{{ formatMoney(month.costsCents) }}</td>
                    <td :class="{ 'text-negative': month.profitCents < 0 }">{{ formatMoney(month.profitCents) }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </template>
          <p v-else class="admin-muted">Nenhum evento em {{ data.year }}.</p>
        </QCard>
      </div>
    </AdminLoadState>
  </div>
</template>

<style scoped>
.dashboard__card-header {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 1rem;
  padding: 1.25rem 1rem 0.5rem;
}

.dashboard__link {
  color: inherit;
  font-weight: 600;
  text-underline-offset: 0.25em;
}

.dashboard__empty,
.dashboard__month {
  margin: 0;
  padding: 0.75rem 1rem;
}

.dashboard__month {
  border-top: 1px solid var(--admin-line);
  font-weight: 600;
}

.dashboard__year {
  padding: 1.25rem 1rem;
}

.dashboard__year-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}

.dashboard__select {
  width: 7rem;
}

.dashboard__totals {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 1rem;
  margin: 1.25rem 0 1.5rem;
}

.dashboard__totals dt {
  color: var(--admin-muted);
  font-size: 0.875rem;
}

.dashboard__totals dd {
  margin: 0;
  font-size: 1.375rem;
  font-weight: 650;
  overflow-wrap: anywhere;
}

.dashboard__note {
  color: var(--q-warning);
}

.dashboard__table {
  position: relative;
  overflow-x: auto;
}

.dashboard__table table {
  width: 100%;
  border-collapse: collapse;
}

.dashboard__table th,
.dashboard__table td {
  padding: 0.625rem 0.5rem;
  border-top: 1px solid var(--admin-line);
  font-weight: 400;
  text-align: right;
  white-space: nowrap;
}

.dashboard__table thead th {
  border-top: 0;
  color: var(--admin-muted);
  font-size: 0.8125rem;
}

.dashboard__table th:first-child {
  padding-left: 0;
  text-align: left;
}

@media (max-width: 699px) {
  .dashboard__totals {
    grid-template-columns: 1fr 1fr;
  }

  .dashboard__totals dd {
    font-size: 1.125rem;
  }

  .dashboard__table {
    font-size: 0.8125rem;
  }

  /* The money columns need the space. */
  .dashboard__table :is(th, td):nth-child(2) {
    display: none;
  }

  .dashboard__table :is(th, td) {
    padding-inline: 0.25rem 0;
  }
}
</style>
