<script setup lang="ts">
import { symRoundedVisibility, symRoundedVisibilityOff } from '@quasar/extras/material-symbols-rounded'

/** Password field with a button to see what was typed. Attributes go to the field. */
defineOptions({ inheritAttrs: false })
const password = defineModel<string>({ required: true })
const isVisible = ref(false)
</script>

<template>
  <QInput v-model="password" v-bind="$attrs" :type="isVisible ? 'text' : 'password'" autocapitalize="none" autocorrect="off" spellcheck="false">
    <template #append>
      <QBtn
        :icon="isVisible ? symRoundedVisibilityOff : symRoundedVisibility"
        :aria-label="isVisible ? 'Esconder a senha' : 'Mostrar a senha'"
        flat
        round
        dense
        @click="isVisible = !isVisible"
      />
    </template>
  </QInput>
</template>
