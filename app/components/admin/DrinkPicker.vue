<script setup lang="ts">
import { simplifyText } from '#shared/utils/texts'
import { useSelectSearch } from '~/admin/useSelectSearch'

/** Drinks of the menu, or any other that is typed. */
const drinks = defineModel<string[]>({ required: true })

interface Option { label: string, name: string }

const { data: menu } = useFetch('/api/admin/drinks', { lazy: true, default: () => [] })
const { query, filter } = useSelectSearch()

const options = computed<Option[]>(() => {
  const name = query.value.trim()
  const found = menu.value.filter(drink => simplifyText(drink.name).includes(simplifyText(name))).map(drink => ({ label: drink.name, name: drink.name }))
  const isKnown = [...menu.value.map(drink => drink.name), ...drinks.value].some(item => simplifyText(item) === simplifyText(name))
  return name && !isKnown ? [...found, { label: `Adicionar “${name}”`, name }] : found
})

const select = useTemplateRef<{ updateInputValue: (text: string) => void }>('select')
function choose(chosen: string[] | null) {
  drinks.value = chosen ?? []
  // Ready for the next one.
  select.value?.updateInputValue('')
}
</script>

<template>
  <QSelect
    ref="select"
    :model-value="drinks"
    :options="options"
    option-value="name"
    emit-value
    multiple
    use-chips
    use-input
    input-debounce="0"
    options-dense
    :placeholder="drinks.length ? undefined : 'Escolha da carta ou escreva outro'"
    autocomplete="off"
    class="drink-picker"
    @filter="filter"
    @update:model-value="choose"
  >
    <template #no-option>
      <p class="drink-picker__none admin-muted">Escreva o nome do drink para adicionar.</p>
    </template>
  </QSelect>
</template>

<style scoped>
/* Grows with the chips, unlike the other fields. */
.drink-picker :deep(.q-field__control) {
  height: auto;
}

.drink-picker :deep(.q-chip) {
  margin: 0.1875rem 0.25rem 0.1875rem 0;
  background: #ece6dd;
  color: var(--admin-text);
  font-size: 0.8125rem;
}

.drink-picker__none {
  margin: 0;
  padding: 0.75rem 1rem;
  font-size: 0.875rem;
}
</style>
