<script setup lang="ts">
import type { AdminClient } from '#shared/types/admin'
import { clientSchema } from '#shared/schemas/client'
import { findSameDocument } from '#shared/utils/clients'
import { formatShortDate } from '#shared/utils/dates'
import { formatPhone } from '#shared/utils/phone'
import { symRoundedChevronRight } from '@quasar/extras/material-symbols-rounded'
import { focusField } from '~/admin/focusField'
import { useEventPanel } from '~/admin/useEventPanel'
import { useItemForm } from '~/admin/useItemForm'
import { useSidePanel } from '~/admin/useSidePanel'

const props = defineProps<{
  client: AdminClient | null
  /** To warn about a repeated document. */
  clients: AdminClient[]
  /** Typed in a search before deciding to create the client. */
  initialName?: string
  /** Field to start at, when the user came to fill it in. */
  startField?: string
  /** Opened over the form of an event, which is the only thing that matters then. */
  isOverEvent?: boolean
}>()
const emit = defineEmits<{ close: [], saved: [id: string], use: [id: string] }>()

const { id, events: _, ...fields } = props.client ?? {}
const draft = ref({
  kind: 'person' as AdminClient['kind'],
  name: props.initialName ?? '',
  document: null as string | null,
  address: null as string | null,
  city: null as string | null,
  state: null as string | null,
  representativeName: null as string | null,
  representativeDocument: null as string | null,
  phone: null as string | null,
  email: null as string | null,
  notes: null as string | null,
  ...fields,
})

const { errors, isSaving, isDeleting, save, remove, markSaved, canLeave } = useItemForm({
  schema: clientSchema,
  getValue: () => draft.value,
  endpoint: '/api/admin/clients',
  id,
  panel: props.isOverEvent ? 'event' : 'edit',
  onDone: (savedId) => {
    if (savedId) emit('saved', savedId)
    emit('close')
  },
})
defineExpose({ canLeave })

/** The client as it is in the list now. An event opened over this form can create events and change the client. */
const current = computed(() => props.clients.find(client => client.id === id) ?? props.client)
const events = computed(() => current.value?.events ?? [])

/** Brings in what was saved meanwhile, except in the fields being edited here. Saving would undo it otherwise. */
watch(current, (client, previous) => {
  if (!client || !previous) return
  const { id: _id, events: _events, ...latest } = client
  const edits = Object.entries(draft.value).filter(([key, value]) => value !== previous[key as keyof typeof latest])
  draft.value = { ...latest, ...Object.fromEntries(edits) }
  if (!edits.length) markSaved()
})

const { getPanelLocation: getEventLocation } = useEventPanel()
const { getPanelLocation: getClientLocation } = useSidePanel('edit')

const kindOptions = [{ label: 'Pessoa física', value: 'person' }, { label: 'Empresa', value: 'company' }]
const isCompany = computed(() => draft.value.kind === 'company')
const sameDocument = computed(() => findSameDocument(props.clients, draft.value.document, id))

const phoneText = computed(() => formatPhone(draft.value.phone ?? ''))
function updatePhone(typed: string | number | null) {
  draft.value.phone = String(typed ?? '').replace(/\D/g, '').slice(0, 13) || null
}

function confirmRemoval() {
  const eventText = events.value.length === 1 ? 'tem 1 evento' : `tem ${events.value.length} eventos`
  remove({
    title: 'Excluir cliente?',
    message: events.value.length
      ? `${props.client?.name} ${eventText}. O cadastro será apagado e ${events.value.length === 1 ? 'o evento continua na agenda, mas fica' : 'os eventos continuam na agenda, mas ficam'} sem cliente. Não dá para desfazer.`
      : `O cadastro de ${props.client?.name} será apagado. Não dá para desfazer.`,
    // Without it the server refuses, in case an event was created meanwhile.
    query: events.value.length ? { keepEvents: 'true' } : undefined,
  }, 'Cliente excluído.')
}

onMounted(() => props.startField && focusField(props.startField))
</script>

<template>
  <AdminPanelForm :is-saving="isSaving" @save="save(id ? 'Cliente salvo.' : 'Cliente criado.')" @close="emit('close')">
    <section class="admin-section">
      <QBtnToggle v-model="draft.kind" :options="kindOptions" unelevated color="white" text-color="primary" toggle-color="primary" class="client-form__kinds" aria-label="Tipo de cliente" />
      <AdminField v-slot="{ control }" :label="isCompany ? 'Razão social' : 'Nome'" :error="errors.name" is-required data-field="name">
        <QInput v-model="draft.name" v-bind="control" autocomplete="off" :data-autofocus="id || startField ? undefined : ''" />
      </AdminField>
      <AdminField v-slot="{ control }" :label="isCompany ? 'CNPJ' : 'CPF'" :error="errors.document" class="client-form__document" data-field="document">
        <AdminDocumentInput v-model="draft.document" v-bind="control" :type="isCompany ? 'cnpj' : 'cpf'" />
      </AdminField>
      <div v-if="sameDocument" class="admin-warning client-form__warning" role="alert">
        <span><strong>{{ sameDocument.name }}</strong> já está no cadastro com este {{ isCompany ? 'CNPJ' : 'CPF' }}.</span>
        <QBtn v-if="isOverEvent" label="Usar este cliente" flat dense color="primary" @click="emit('use', sameDocument.id)" />
        <QBtn v-else :to="getClientLocation(sameDocument.id)" label="Abrir cadastro" flat dense color="primary" />
      </div>
    </section>

    <section v-if="isCompany" class="admin-section" aria-labelledby="client-representative">
      <h3 id="client-representative" class="admin-section__heading">Representante legal</h3>
      <div class="client-form__pair">
        <AdminField v-slot="{ control }" label="Nome" :error="errors.representativeName" data-field="representativeName">
          <QInput v-model="draft.representativeName" v-bind="control" autocomplete="off" />
        </AdminField>
        <AdminField v-slot="{ control }" label="CPF" :error="errors.representativeDocument" data-field="representativeDocument">
          <AdminDocumentInput v-model="draft.representativeDocument" v-bind="control" type="cpf" />
        </AdminField>
      </div>
    </section>

    <section class="admin-section" aria-labelledby="client-contact">
      <h3 id="client-contact" class="admin-section__heading">Contato</h3>
      <div class="client-form__contact">
        <AdminField v-slot="{ control }" label="Telefone" :error="errors.phone" data-field="phone">
          <QInput :model-value="phoneText" v-bind="control" inputmode="tel" placeholder="(00) 00000-0000" autocomplete="off" @update:model-value="updatePhone" />
        </AdminField>
        <AdminField v-slot="{ control }" label="E-mail" :error="errors.email" data-field="email">
          <QInput v-model="draft.email" v-bind="control" inputmode="email" autocomplete="off" />
        </AdminField>
      </div>
    </section>

    <section class="admin-section" aria-labelledby="client-address">
      <h3 id="client-address" class="admin-section__heading">Endereço {{ isCompany ? 'da empresa' : 'do cliente' }}</h3>
      <AdminField v-slot="{ control }" label="Endereço" :error="errors.address" data-field="address">
        <QInput v-model="draft.address" v-bind="control" placeholder="Rua, número e bairro" autocomplete="off" />
      </AdminField>
      <div class="client-form__city">
        <AdminField v-slot="{ control }" label="Cidade" :error="errors.city">
          <QInput v-model="draft.city" v-bind="control" autocomplete="off" />
        </AdminField>
        <AdminField v-slot="{ control }" label="Estado" :error="errors.state">
          <AdminStateSelect v-model="draft.state" v-bind="control" />
        </AdminField>
      </div>
    </section>

    <section class="admin-section">
      <AdminField v-slot="{ control }" label="Observações" :error="errors.notes">
        <QInput v-model="draft.notes" v-bind="control" type="textarea" rows="3" />
      </AdminField>
    </section>

    <section v-if="id && !isOverEvent" class="admin-section" aria-labelledby="client-events">
      <h3 id="client-events" class="admin-section__heading">Eventos <span v-if="events.length" class="admin-muted">{{ events.length }}</span></h3>
      <ul v-if="events.length" class="client-form__events">
        <li v-for="event in events" :key="event.id">
          <NuxtLink :to="getEventLocation(event.id)" aria-current-value="false">
            <span class="admin-muted admin-number">{{ formatShortDate(event.date) }}</span>
            <strong>{{ event.title }}</strong>
            <QIcon :name="symRoundedChevronRight" size="20px" class="admin-muted" />
          </NuxtLink>
        </li>
      </ul>
      <p v-else class="admin-hint">Nenhum evento. Escolha este cliente ao criar um evento na agenda.</p>
    </section>

    <div v-if="id && !isOverEvent" class="admin-section admin-section--danger">
      <QBtn label="Excluir cliente" flat color="negative" :loading="isDeleting" @click="confirmRemoval" />
    </div>
  </AdminPanelForm>
</template>

<style scoped>
.client-form__kinds {
  justify-self: start;
  border: 1px solid var(--admin-control-line);
  border-radius: var(--admin-control-radius);
}

.client-form__document {
  width: 12rem;
}

.client-form__warning {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.25rem 1rem;
  padding: 0.5rem 0.75rem;
}

.client-form__pair,
.client-form__contact,
.client-form__city {
  display: grid;
  gap: 0.75rem;
}

.client-form__pair {
  grid-template-columns: minmax(0, 1fr) 9.75rem;
}

.client-form__contact {
  grid-template-columns: 10.5rem minmax(0, 1fr);
}

.client-form__city {
  grid-template-columns: minmax(0, 1fr) 6.5rem;
}

.client-form__events {
  margin: 0;
  padding: 0;
  border: 1px solid var(--admin-line);
  border-radius: 10px;
  list-style: none;
}

.client-form__events li + li {
  border-top: 1px solid var(--admin-line);
}

.client-form__events a {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  min-height: 2.75rem;
  padding: 0.5rem 0.5rem 0.5rem 0.75rem;
  border-radius: 10px;
  color: inherit;
  font-size: 0.875rem;
  text-decoration: none;
}

.client-form__events a:hover {
  background: rgb(0 0 0 / 3%);
}

.client-form__events a:focus-visible {
  outline: 2px solid var(--q-primary);
  outline-offset: -2px;
}

.client-form__events strong {
  flex: 1;
  min-width: 0;
  font-weight: 600;
  overflow-wrap: anywhere;
}

@media (max-width: 699px) {
  .client-form__pair,
  .client-form__contact {
    grid-template-columns: minmax(0, 1fr);
  }

  .client-form__pair > :last-child {
    width: 9.75rem;
  }

  .client-form__contact > :first-child {
    width: 10.5rem;
  }
}
</style>
