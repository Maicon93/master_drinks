<script setup lang="ts">
import type { EventSummary } from '#shared/types/admin'
import { formatLongDate, getMonthGrid, getToday, weekdayNames } from '#shared/utils/dates'
import { NEW_EVENT, useEventPanel } from '~/admin/useEventPanel'

const props = defineProps<{ month: string, events: EventSummary[] }>()

const { getPanelLocation } = useEventPanel()
const today = getToday()
const days = computed(() => getMonthGrid(props.month).map(date => ({
  date,
  day: Number(date.slice(8)),
  isOutside: !date.startsWith(props.month),
  events: props.events.filter(event => event.date === date),
})))
</script>

<template>
  <div class="calendar">
    <div class="calendar__weekdays" aria-hidden="true">
      <span v-for="name in weekdayNames" :key="name">{{ name.slice(0, 3) }}</span>
    </div>
    <ul class="calendar__days">
      <li
        v-for="{ date, day, isOutside, events: dayEvents } in days"
        :key="date"
        class="calendar__day"
        :class="{ 'calendar__day--outside': isOutside, 'calendar__day--today': date === today }"
      >
        <NuxtLink :to="getPanelLocation(NEW_EVENT, date)" aria-current-value="false" class="calendar__new" :aria-label="`Novo evento em ${formatLongDate(date)}`">
          <span class="calendar__number">{{ day }}</span>
        </NuxtLink>
        <NuxtLink v-for="event in dayEvents" :key="event.id" :to="getPanelLocation(event.id)" aria-current-value="false" class="calendar__event" :title="event.title">
          <span v-if="event.time" class="calendar__time">{{ event.time }}</span> {{ event.title }}
        </NuxtLink>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.calendar__weekdays,
.calendar__days {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
}

.calendar__weekdays {
  padding-block: 0.625rem;
  color: var(--admin-muted);
  font-size: 0.8125rem;
  font-weight: 600;
  text-align: center;
}

.calendar__days {
  margin: 0;
  padding: 0;
  list-style: none;
}

.calendar__day {
  position: relative;
  display: grid;
  align-content: start;
  gap: 0.25rem;
  min-height: 6.75rem;
  padding: 0.375rem;
  border-top: 1px solid var(--admin-line);
}

.calendar__day:not(:nth-child(7n + 1)) {
  border-left: 1px solid var(--admin-line);
}

.calendar__day--outside {
  background: #faf8f6;
}

.calendar__day--outside .calendar__number {
  color: #857b72;
}

/* The whole cell creates an event; the events in it stay on top. */
.calendar__new {
  color: inherit;
  text-decoration: none;
}

.calendar__new::after {
  content: '';
  position: absolute;
  inset: 0;
}

.calendar__new:hover::after {
  background: rgb(0 0 0 / 3%);
}

.calendar__new:focus-visible {
  outline: none;
}

.calendar__new:focus-visible::after {
  outline: 2px solid var(--q-primary);
  outline-offset: -2px;
}

.calendar__number {
  display: grid;
  place-items: center;
  width: 1.75rem;
  height: 1.75rem;
  border-radius: 50%;
  font-size: 0.875rem;
}

.calendar__day--today .calendar__number {
  background: var(--q-primary);
  color: #fff;
  font-weight: 650;
}

.calendar__event {
  position: relative;
  z-index: 1;
  display: block;
  overflow: hidden;
  padding: 0.25rem 0.5rem;
  border-radius: 6px;
  background: #ece5da;
  color: var(--admin-text);
  font-size: 0.8125rem;
  font-weight: 550;
  line-height: 1.35;
  text-decoration: none;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.calendar__event:hover {
  background: #ded3c3;
}

.calendar__event:focus-visible {
  outline: 2px solid var(--q-primary);
}

.calendar__time {
  font-variant-numeric: tabular-nums;
}

/* On phones each event is a bar; the list below the calendar has the details. */
@media (max-width: 699px) {
  .calendar__day {
    min-height: 3.5rem;
    justify-items: center;
    gap: 0.1875rem;
    padding: 0.25rem;
  }

  .calendar__event {
    width: 1.5rem;
    height: 0.375rem;
    padding: 0;
    background: var(--q-primary);
    color: transparent;
    font-size: 0;
    pointer-events: none;
  }
}
</style>
