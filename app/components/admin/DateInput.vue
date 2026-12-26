<script setup lang="ts">
import { symRoundedEvent } from '@quasar/extras/material-symbols-rounded'
import { formatShortDate, isValidDate } from '#shared/utils/dates'

/** `YYYY-MM-DD`, or whatever was typed while the date is incomplete, so validation can complain about it. */
const date = defineModel<string>({ required: true })

const text = computed(() => isValidDate(date.value) ? formatShortDate(date.value) : date.value)

function update(typed: string | number | null) {
  const value = String(typed ?? '')
  const isoDate = value.split('/').reverse().join('-')
  date.value = isValidDate(isoDate) ? isoDate : value
}
</script>

<template>
  <QInput :model-value="text" mask="##/##/####" inputmode="numeric" placeholder="dd/mm/aaaa" @update:model-value="update">
    <template #append>
      <QBtn :icon="symRoundedEvent" flat round dense size="sm" aria-label="Escolher no calendário">
        <QPopupProxy cover>
          <QDate v-close-popup :model-value="isValidDate(date) ? date : null" mask="YYYY-MM-DD" minimal no-unset @update:model-value="date = $event" />
        </QPopupProxy>
      </QBtn>
    </template>
  </QInput>
</template>
