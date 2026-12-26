<script setup lang="ts">
import { formatMoney, parseTypedMoney } from '#shared/utils/money'

const amount = defineModel<number | null>({ required: true })

const text = computed(() => amount.value === null ? '' : formatMoney(amount.value))

function update(typed: string | number | null) {
  const value = String(typed ?? '')
  const parsed = parseTypedMoney(value)
  // Erasing past zero empties the field.
  amount.value = parsed === 0 && value.length < text.value.length ? null : parsed
}
</script>

<template>
  <QInput :model-value="text" inputmode="numeric" autocomplete="off" placeholder="R$ 0,00" input-class="admin-number" @update:model-value="update" />
</template>
