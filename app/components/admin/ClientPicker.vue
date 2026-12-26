<script setup lang="ts">
import type { AdminClient } from '#shared/types/admin'
import { symRoundedAdd, symRoundedClose } from '@quasar/extras/material-symbols-rounded'
import { describeClient, searchClients } from '#shared/utils/clients'
import { getErrorMessage } from '~/admin/feedback'
import { useNestedPanel } from '~/admin/useNestedPanel'
import { useSelectSearch } from '~/admin/useSelectSearch'

/** Chooses the client of an event. A client can be created or edited over it, without leaving the event. */
defineProps<{ error?: string }>()
const clientId = defineModel<string | null>({ required: true })

interface Option { label: string, details: string, id: string | null, name?: string }

const { data: clients, error: loadError, refresh } = useFetch('/api/admin/clients', { lazy: true, default: () => [] as AdminClient[] })
const selected = computed(() => clients.value.find(client => client.id === clientId.value) ?? null)
const { query, filter } = useSelectSearch()

function toOption(client: AdminClient): Option {
  return { id: client.id, label: client.name, details: describeClient(client) }
}

const options = computed<Option[]>(() => {
  const name = query.value.trim()
  const found = searchClients(clients.value, name).map(toOption)
  return name ? [...found, { id: null, name, label: `Novo cliente “${name}”`, details: '' }] : found
})

function choose(option: Option | null) {
  if (option && !option.id) openForm({ client: null, initialName: option.name })
  else clientId.value = option?.id ?? null
}

const clientForm = useTemplateRef<{ canLeave: () => Promise<boolean> }>('clientForm')
const { isOpen: isFormOpen, content: form, open: openForm, close: closeForm, clear: clearForm } = useNestedPanel<{
  client: AdminClient | null
  initialName?: string
  startField?: string
  onSaved?: () => void
}>(clientForm)

async function useSaved(id: string) {
  const { onSaved } = form.value ?? {}
  // Joins the request that the form has just started.
  await refresh({ dedupe: 'defer' })
  clientId.value = id
  onSaved?.()
}

function use(id: string) {
  clientId.value = id
  isFormOpen.value = false
}

defineExpose({
  /** Opens the chosen client at a field that is missing. */
  editField(startField: string, onSaved: () => void) {
    if (selected.value) openForm({ client: selected.value, startField, onSaved })
  },
})
</script>

<template>
  <div class="client-picker">
    <AdminField v-slot="{ control }" label="Cliente" is-label-hidden :error="error ?? (loadError ? getErrorMessage(loadError) : undefined)" data-field="clientId">
      <QSelect
        :model-value="selected && toOption(selected)"
        v-bind="control"
        :options="options"
        option-value="id"
        use-input
        fill-input
        hide-selected
        input-debounce="0"
        clearable
        :clear-icon="symRoundedClose"
        :placeholder="selected ? undefined : 'Busque por nome, documento ou telefone'"
        autocomplete="off"
        @filter="filter"
        @update:model-value="choose"
      >
        <template #option="{ opt, itemProps }">
          <QItem v-bind="itemProps" :class="{ 'client-picker__new': !opt.id }">
            <QItemSection>
              <span class="client-picker__name">{{ opt.label }}</span>
              <span v-if="opt.details" class="client-picker__details admin-muted">{{ opt.details }}</span>
            </QItemSection>
          </QItem>
        </template>
        <template #no-option>
          <p class="client-picker__none admin-muted">Nenhum cliente cadastrado.</p>
        </template>
      </QSelect>
    </AdminField>
    <p v-if="selected" class="admin-hint admin-number">{{ describeClient(selected) || 'Sem documento e sem contato' }}</p>
    <div class="client-picker__actions">
      <QBtn v-if="selected" label="Editar cliente" flat color="primary" @click="openForm({ client: selected })" />
      <QBtn label="Novo cliente" :icon="symRoundedAdd" flat color="primary" @click="openForm({ client: null })" />
    </div>

    <AdminSidePanel :is-open="isFormOpen" :title="form?.client ? 'Editar cliente' : 'Novo cliente'" @close="closeForm" @hide="clearForm">
      <AdminClientForm
        v-if="form"
        ref="clientForm"
        :client="form.client"
        :clients="clients"
        :initial-name="form.initialName"
        :start-field="form.startField"
        is-over-event
        @saved="useSaved"
        @use="use"
        @close="closeForm"
      />
    </AdminSidePanel>
  </div>
</template>

<style scoped>
.client-picker {
  display: grid;
  gap: 0.375rem;
}

.client-picker__name {
  font-size: 0.875rem;
  font-weight: 550;
  overflow-wrap: anywhere;
}

.client-picker__details {
  font-size: 0.75rem;
}

.client-picker__new {
  border-top: 1px solid var(--admin-line);
}

.client-picker__none {
  margin: 0;
  padding: 0.75rem 1rem;
  font-size: 0.875rem;
}

.client-picker__actions {
  display: flex;
  gap: 0.25rem;
  margin-left: -0.75rem;
}

.client-picker__actions > .q-btn {
  padding-inline: 0.75rem;
}
</style>
