<script setup lang="ts">
import { symRoundedAdd, symRoundedChevronLeft, symRoundedChevronRight } from '@quasar/extras/material-symbols-rounded'
import { addMonths, getMonthGrid, getToday, isValidDate, monthNames } from '#shared/utils/dates'
import { NEW_EVENT, useEventPanel } from '~/admin/useEventPanel'

definePageMeta({ layout: 'admin', middleware: 'admin' })
useHead({ title: 'Agenda' })

const route = useRoute()
const router = useRouter()
const { getPanelLocation } = useEventPanel()
const today = getToday()

// The address keeps the view and the month, so going back from an event returns to the same place.
const view = computed(() => route.query.view === 'list' ? 'list' : 'calendar')
const month = computed(() => {
  const value = String(route.query.month ?? '')
  return isValidDate(`${value}-01`) ? value : today.slice(0, 7)
})
const showPast = ref(false)

const query = computed(() => {
  if (view.value === 'list') return {}
  const days = getMonthGrid(month.value)
  return { from: days[0], to: days.at(-1) }
})
const { data, status, error, refresh } = useFetch('/api/admin/events', { query, lazy: true, default: () => null })

const monthTitle = computed(() => `${monthNames[Number(month.value.slice(5)) - 1]} de ${month.value.slice(0, 4)}`)
const monthEvents = computed(() => data.value?.filter(event => event.date.startsWith(month.value)) ?? [])
const upcomingEvents = computed(() => data.value?.filter(event => event.date >= today) ?? [])
const pastEvents = computed(() => data.value?.filter(event => event.date < today).toReversed() ?? [])

function showMonth(value: string) {
  router.replace({ query: { ...route.query, month: value } })
}

function showView(value: string) {
  router.replace({ query: { ...route.query, view: value } })
}
</script>

<template>
  <div class="admin-page">
    <AdminPageHeader title="Agenda">
      <QBtn :to="getPanelLocation(NEW_EVENT)" label="Novo evento" :icon="symRoundedAdd" unelevated color="primary" />
    </AdminPageHeader>

    <div class="agenda__toolbar">
      <div v-if="view === 'calendar'" class="agenda__month">
        <QBtn :icon="symRoundedChevronLeft" flat round aria-label="Mês anterior" @click="showMonth(addMonths(month, -1))" />
        <h2 class="admin-subtitle agenda__month-title" aria-live="polite">{{ monthTitle }}</h2>
        <QBtn :icon="symRoundedChevronRight" flat round aria-label="Próximo mês" @click="showMonth(addMonths(month, 1))" />
        <QBtn v-if="month !== today.slice(0, 7)" label="Hoje" flat color="primary" @click="showMonth(today.slice(0, 7))" />
      </div>
      <QBtnToggle
        :model-value="view"
        :options="[{ label: 'Mês', value: 'calendar' }, { label: 'Lista', value: 'list' }]"
        unelevated
        color="white"
        text-color="primary"
        toggle-color="primary"
        class="agenda__toggle"
        aria-label="Modo de exibição"
        @update:model-value="showView"
      />
    </div>

    <AdminLoadState :status="status" :error="error" :has-data="!!data" @retry="refresh()">
      <div v-if="view === 'calendar'" class="admin-stack">
        <QCard class="admin-card agenda__calendar">
          <AdminEventCalendar :month="month" :events="data ?? []" />
        </QCard>
        <QCard class="admin-card agenda__month-list">
          <AdminEventList v-if="monthEvents.length" :events="monthEvents" />
          <p v-else class="agenda__empty admin-muted">Nenhum evento neste mês. Toque em um dia para criar.</p>
        </QCard>
      </div>

      <div v-else class="admin-stack">
        <QCard class="admin-card">
          <h2 class="admin-subtitle agenda__heading">Próximos</h2>
          <AdminEventList v-if="upcomingEvents.length" :events="upcomingEvents" />
          <p v-else class="agenda__empty admin-muted">Nenhum evento marcado daqui para frente.</p>
        </QCard>
        <QCard v-if="pastEvents.length" class="admin-card">
          <h2 class="admin-subtitle agenda__heading">Já realizados</h2>
          <AdminEventList v-if="showPast" :events="pastEvents" />
          <QBtn v-else :label="`Mostrar ${pastEvents.length}`" flat color="primary" class="agenda__show-past" @click="showPast = true" />
        </QCard>
      </div>
    </AdminLoadState>
  </div>
</template>

<style scoped>
.agenda__toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem;
  margin-bottom: 1rem;
}

.agenda__month {
  display: flex;
  align-items: center;
  gap: 0.25rem;
}

.agenda__month-title {
  min-width: 10.5rem;
  text-align: center;
}

.agenda__month-title::first-letter {
  text-transform: uppercase;
}

.agenda__toggle {
  margin-left: auto;
  border: 1px solid var(--admin-line);
  border-radius: 8px;
}

.agenda__calendar {
  overflow: hidden;
}

/* The calendar itself is readable on larger screens. */
.agenda__month-list {
  display: none;
}

.agenda__heading {
  padding: 1.25rem 1rem 0.5rem;
}

.agenda__empty {
  margin: 0;
  padding: 1rem;
}

.agenda__show-past {
  margin: 0 0.25rem 0.75rem;
}

@media (max-width: 699px) {
  .agenda__month-list {
    display: block;
  }
}
</style>
