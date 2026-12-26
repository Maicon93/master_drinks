<script setup lang="ts">
import type { MonthSummary } from '#shared/types/admin'
import { monthNames } from '#shared/utils/dates'
import { formatMoney } from '#shared/utils/money'

const props = defineProps<{ months: MonthSummary[] }>()

const largest = computed(() => Math.max(...props.months.flatMap(month => [month.grossCents, month.costsCents])))

/** Rounds the top of the scale up to 1, 2, 2.5 or 5 times a power of ten. */
const scaleTop = computed(() => {
  const power = 10 ** Math.floor(Math.log10(largest.value || 1))
  return [1, 2, 2.5, 5, 10].map(factor => factor * power).find(top => top >= largest.value)!
})
const ticks = computed(() => [1, 0.5, 0].map(share => ({ share, label: formatCompact(share * scaleTop.value) })))

function formatCompact(cents: number) {
  return (cents / 100).toLocaleString('pt-BR', { notation: 'compact', maximumFractionDigits: 1 })
}

function toHeight(cents: number) {
  return `${cents / scaleTop.value * 100}%`
}

function describe(month: MonthSummary) {
  return `${monthNames[month.month - 1]}: bruto ${formatMoney(month.grossCents)}, custos ${formatMoney(month.costsCents)}, lucro ${formatMoney(month.profitCents)}`
}
</script>

<template>
  <figure class="chart">
    <figcaption class="chart__legend">
      <span><i class="chart__key chart__key--gross" />Valor bruto</span>
      <span><i class="chart__key chart__key--costs" />Custos</span>
      <span class="admin-muted">em reais</span>
    </figcaption>
    <div class="chart__plot">
      <div class="chart__scale" aria-hidden="true">
        <span v-for="tick in ticks" :key="tick.share" :style="{ bottom: `${tick.share * 100}%` }">{{ tick.label }}</span>
      </div>
      <ul class="chart__months">
        <li v-for="month in months" :key="month.month" tabindex="0" :aria-label="describe(month)" class="chart__month">
          <span class="chart__bar chart__bar--gross" :style="{ height: toHeight(month.grossCents) }" />
          <span class="chart__bar chart__bar--costs" :style="{ height: toHeight(month.costsCents) }" />
          <span class="chart__label" aria-hidden="true">{{ monthNames[month.month - 1]!.slice(0, 3) }}</span>
          <span class="chart__tooltip" aria-hidden="true">
            <strong>{{ monthNames[month.month - 1] }}</strong>
            <span>Bruto <b>{{ formatMoney(month.grossCents) }}</b></span>
            <span>Custos <b>{{ formatMoney(month.costsCents) }}</b></span>
            <span>Lucro <b>{{ formatMoney(month.profitCents) }}</b></span>
          </span>
        </li>
      </ul>
    </div>
  </figure>
</template>

<style scoped>
.chart {
  --gross: #2a78d6;
  --costs: #eb6834;
  margin: 0;
}

.chart__legend {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem 1.25rem;
  font-size: 0.875rem;
}

.chart__key {
  display: inline-block;
  width: 0.75rem;
  height: 0.75rem;
  margin-right: 0.5rem;
  border-radius: 3px;
}

.chart__key--gross,
.chart__bar--gross {
  background: var(--gross);
}

.chart__key--costs,
.chart__bar--costs {
  background: var(--costs);
}

.chart__plot {
  position: relative;
  height: 14rem;
  margin: 1.5rem 0 1.75rem 3.5rem;
  background: linear-gradient(var(--admin-line), var(--admin-line)) 0 50% / 100% 1px no-repeat;
  border-block: 1px solid var(--admin-line);
}

.chart__scale span {
  position: absolute;
  right: calc(100% + 0.5rem);
  color: var(--admin-muted);
  font-size: 0.75rem;
  white-space: nowrap;
  transform: translateY(50%);
}

.chart__months {
  display: grid;
  grid-template-columns: repeat(12, 1fr);
  height: 100%;
  margin: 0;
  padding: 0;
  list-style: none;
}

.chart__month {
  position: relative;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  gap: 2px;
  height: 100%;
}

.chart__month:hover,
.chart__month:focus {
  background: rgb(0 0 0 / 4%);
  outline: none;
}

.chart__month:focus-visible {
  outline: 2px solid var(--q-primary);
}

.chart__bar {
  width: min(32%, 1.125rem);
  border-radius: 4px 4px 0 0;
}

.chart__label {
  position: absolute;
  top: calc(100% + 0.375rem);
  color: var(--admin-muted);
  font-size: 0.75rem;
}

.chart__tooltip {
  position: absolute;
  bottom: calc(100% - 3rem);
  left: 50%;
  z-index: 5;
  display: none;
  gap: 0.25rem;
  width: max-content;
  padding: 0.625rem 0.75rem;
  border-radius: 8px;
  background: #171412;
  color: #fff;
  font-size: 0.8125rem;
  pointer-events: none;
  transform: translateX(-50%);
}

.chart__tooltip > span {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
}

.chart__month:hover .chart__tooltip,
.chart__month:focus .chart__tooltip {
  display: grid;
}

/* Keeps the tooltip inside the page at both ends of the year. */
.chart__month:nth-child(-n + 3) .chart__tooltip {
  left: 0;
  transform: none;
}

.chart__month:nth-child(n + 10) .chart__tooltip {
  right: 0;
  left: auto;
  transform: none;
}

@media (max-width: 599px) {
  .chart__plot {
    margin-left: 2.75rem;
  }

  /* Twelve names do not fit, so every other month is named. */
  .chart__month:nth-child(even) .chart__label {
    display: none;
  }
}
</style>
