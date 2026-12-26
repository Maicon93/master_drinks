<script setup lang="ts">
import { symRoundedSchedule } from '@quasar/extras/material-symbols-rounded'

const time = defineModel<string | null>({ required: true })
</script>

<template>
  <QInput v-model="time" class="time-input" mask="##:##" inputmode="numeric" placeholder="00:00">
    <template #append>
      <QBtn :icon="symRoundedSchedule" flat round dense size="sm" aria-label="Escolher o horário">
        <QPopupProxy cover>
          <QTime v-model="time" mask="HH:mm" format24h>
            <div class="row justify-end"><QBtn v-close-popup label="Pronto" flat color="primary" /></div>
          </QTime>
        </QPopupProxy>
      </QBtn>
    </template>
  </QInput>
</template>
