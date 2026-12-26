<script setup lang="ts">
/** Whole number, or `null` while empty. */
defineProps<{ maxDigits: number }>()
const number = defineModel<number | null>({ required: true })

const text = computed({
  get: () => number.value === null ? '' : String(number.value),
  set: (typed: string | null) => number.value = typed ? Number(typed) : null,
})
</script>

<template>
  <QInput v-model="text" :mask="'#'.repeat(maxDigits)" inputmode="numeric" autocomplete="off" />
</template>
