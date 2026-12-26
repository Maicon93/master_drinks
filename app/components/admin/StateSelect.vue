<script setup lang="ts">
import { symRoundedClose } from '@quasar/extras/material-symbols-rounded'
import { brazilianStates } from '#shared/utils/states'

/** Lists the names and shows only the abbreviation of the chosen state. */
const state = defineModel<string | null>({ required: true })

const options = Object.entries(brazilianStates).map(([value, name]) => ({ value, label: `${name} (${value})` }))
</script>

<template>
  <QSelect v-model="state" :options="options" emit-value map-options options-dense :display-value="state ?? ''" clearable :clear-icon="symRoundedClose" />
</template>
