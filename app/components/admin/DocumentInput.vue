<script setup lang="ts">
import { formatDocument, normalizeDocument } from '#shared/utils/document'

/** CPF or CNPJ, formatted while typing and kept without punctuation. */
const props = defineProps<{ type: 'cpf' | 'cnpj' }>()
const document = defineModel<string | null>({ required: true })

const length = computed(() => props.type === 'cpf' ? 11 : 14)
const text = computed(() => formatDocument(document.value ?? '', props.type))

function update(typed: string | number | null) {
  const characters = normalizeDocument(String(typed ?? ''))
  document.value = (props.type === 'cpf' ? characters.replace(/\D/g, '') : characters).slice(0, length.value) || null
}
</script>

<template>
  <QInput :model-value="text" :maxlength="type === 'cpf' ? 14 : 18" :inputmode="type === 'cpf' ? 'numeric' : 'text'" autocomplete="off" @update:model-value="update" />
</template>
