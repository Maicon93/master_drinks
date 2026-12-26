<script setup lang="ts">
import type { EventSummary } from '#shared/types/admin'
import { formatShortDate, getWeekday, monthNames } from '#shared/utils/dates'
import { formatMoney } from '#shared/utils/money'
import { useEventPanel } from '~/admin/useEventPanel'

defineProps<{ events: EventSummary[] }>()

const { getPanelLocation } = useEventPanel()

function getDetails(event: EventSummary) {
  return [getWeekday(event.date), event.time, event.venue, event.city].filter(Boolean).join(' · ')
}
</script>

<template>
  <ul class="event-list">
    <li v-for="event in events" :key="event.id">
      <NuxtLink :to="getPanelLocation(event.id)" aria-current-value="false" class="event-list__link">
        <span class="event-list__date" aria-hidden="true">
          <strong>{{ event.date.slice(8) }}</strong>{{ monthNames[Number(event.date.slice(5, 7)) - 1]!.slice(0, 3) }}
        </span>
        <span class="event-list__text">
          <strong>{{ event.title }}</strong>
          <span class="admin-muted"><span class="event-list__full-date">{{ formatShortDate(event.date) }} · </span>{{ getDetails(event) }}</span>
        </span>
        <span v-if="event.grossAmountCents !== null" class="event-list__amount admin-number">{{ formatMoney(event.grossAmountCents) }}</span>
      </NuxtLink>
    </li>
  </ul>
</template>

<style scoped>
.event-list {
  margin: 0;
  padding: 0;
  list-style: none;
}

.event-list li + li {
  border-top: 1px solid var(--admin-line);
}

.event-list__link {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 0.75rem 1rem;
  color: inherit;
  text-decoration: none;
}

.event-list__link:hover {
  background: rgb(0 0 0 / 3%);
}

.event-list__link:focus-visible {
  outline: 2px solid var(--q-primary);
  outline-offset: -2px;
}

.event-list__date {
  flex: none;
  display: grid;
  justify-items: center;
  width: 3rem;
  font-size: 0.75rem;
  line-height: 1.2;
}

.event-list__date strong {
  font-size: 1.375rem;
}

.event-list__text {
  flex: 1;
  display: grid;
  min-width: 0;
  overflow-wrap: anywhere;
}

.event-list__text > span {
  font-size: 0.875rem;
}

.event-list__amount {
  font-weight: 600;
  white-space: nowrap;
}

@media (max-width: 599px) {
  .event-list__link {
    flex-wrap: wrap;
    gap: 0.25rem 0.75rem;
  }

  .event-list__amount {
    width: 100%;
    padding-left: 3.75rem;
    font-size: 0.875rem;
  }
}
</style>
