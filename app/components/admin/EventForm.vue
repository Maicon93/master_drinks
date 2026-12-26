<script setup lang="ts">
import type { EventDetails } from '#shared/types/admin'
import type { MissingField } from '#shared/utils/contract'
import { symRoundedAdd, symRoundedClose } from '@quasar/extras/material-symbols-rounded'
import { eventSchema } from '#shared/schemas/event'
import { formatMoney, sumCents } from '#shared/utils/money'
import { uploadContract } from '~/admin/contracts'
import { focusField } from '~/admin/focusField'
import { confirmAction, getErrorMessage, notifyError, notifySuccess } from '~/admin/feedback'
import { useEventPanel } from '~/admin/useEventPanel'
import { useUnsavedChanges } from '~/admin/useUnsavedChanges'
import { getListError, useValidation } from '~/admin/useValidation'

const props = defineProps<{ event: Omit<EventDetails, 'id'> & { id?: string } }>()
const emit = defineEmits<{ close: [] }>()

function createDraft({ id, contract, costs, ...fields }: typeof props.event) {
  return {
    ...fields,
    costs: costs.map(cost => ({ title: cost.title, amountCents: cost.amountCents as number | null })),
  }
}

const eventId = props.event.id
const draft = ref(createDraft(props.event))
const contract = ref(props.event.contract)
/** Contract chosen before the event exists: it is sent right after the event is created. */
const pendingContract = ref<File | null>(null)

const { errors, validate } = useValidation(eventSchema, () => draft.value)
const { isDirty, markSaved } = useUnsavedChanges(() => [draft.value, pendingContract.value?.name], 'event')
const { getPanelLocation } = useEventPanel()
const isSaving = ref(false)
const isDeleting = ref(false)

const costList = useTemplateRef('costList')
const costsTotal = computed(() => sumCents(draft.value.costs.map(cost => cost.amountCents)))
const profit = computed(() => (draft.value.grossAmountCents ?? 0) - costsTotal.value)

/** Ways to pay that come up most, written to follow "da seguinte forma:" in the contract. */
const paymentSuggestions = [
  { label: 'PIX na data', text: 'via PIX/transferência bancária na data do evento' },
  { label: '50% + 50%', text: '50% na assinatura e 50% na entrega do serviço' },
  { label: 'PIX na assinatura', text: 'via PIX/transferência bancária na assinatura do contrato' },
]

const clientPicker = useTemplateRef<{ editField: (field: string, onSaved: () => void) => void }>('clientPicker')

/** Takes the user to something the contract needs. After a client is saved, the contract goes on. */
function fillIn({ source, field }: MissingField, resume: () => void) {
  if (source === 'client') clientPicker.value?.editField(field, resume)
  else focusField(field)
}

async function addCost() {
  draft.value.costs.push({ title: '', amountCents: null })
  await nextTick()
  costList.value?.querySelector<HTMLElement>('li:last-child input')?.focus()
}

/** Stores the event without closing the panel. Returns its id, or `null` if something needs attention. */
async function store(): Promise<string | null> {
  draft.value.costs = draft.value.costs.filter(cost => cost.title.trim() || cost.amountCents !== null)
  const data = validate()
  if (!data) return null

  isSaving.value = true
  try {
    const saved = eventId
      ? await $fetch(`/api/admin/events/${eventId}`, { method: 'PUT', body: data })
      : await $fetch('/api/admin/events', { method: 'POST', body: data })
    draft.value = createDraft(saved)
    const contractError = pendingContract.value ? await sendContract(saved.id, pendingContract.value) : null
    pendingContract.value = null
    markSaved()
    // Updates the agenda and the totals behind the panel.
    refreshNuxtData()
    if (contractError) {
      notifyError(`O evento foi criado, mas o contrato não foi enviado. ${contractError}`)
      await navigateTo(getPanelLocation(saved.id), { replace: true })
      return null
    }
    return saved.id
  }
  catch (error) {
    notifyError(error)
    return null
  }
  finally {
    isSaving.value = false
  }
}

async function save() {
  if (!await store()) return
  notifySuccess(eventId ? 'Evento salvo.' : 'Evento criado.')
  emit('close')
}

async function sendContract(id: string, file: File): Promise<string | null> {
  try {
    await uploadContract(id, file)
    return null
  }
  catch (error) {
    return getErrorMessage(error)
  }
}

async function remove() {
  const isConfirmed = await confirmAction({
    title: 'Excluir evento?',
    message: contract.value
      ? 'O evento, os custos e o contrato em PDF serão apagados. Não dá para desfazer.'
      : 'O evento e os custos serão apagados. Não dá para desfazer.',
    confirmLabel: 'Excluir',
  })
  if (!isConfirmed) return
  isDeleting.value = true
  try {
    await $fetch(`/api/admin/events/${eventId}`, { method: 'DELETE' as const })
    markSaved()
    notifySuccess('Evento excluído.')
    refreshNuxtData()
    emit('close')
  }
  catch (error) {
    notifyError(error)
  }
  finally {
    isDeleting.value = false
  }
}
</script>

<template>
  <AdminPanelForm :is-saving="isSaving" @save="save" @close="emit('close')">
    <section class="admin-section">
      <AdminField v-slot="{ control }" label="Título" :error="errors.title" is-required data-field="title">
        <QInput v-model="draft.title" v-bind="control" autocomplete="off" :data-autofocus="eventId ? undefined : ''" />
      </AdminField>
      <div class="event-form__schedule">
        <AdminField v-slot="{ control }" label="Data" :error="errors.date" is-required data-field="date">
          <AdminDateInput v-model="draft.date" v-bind="control" />
        </AdminField>
        <AdminField v-slot="{ control }" label="Horário" :error="errors.time" data-field="time">
          <AdminTimeInput v-model="draft.time" v-bind="control" />
        </AdminField>
        <AdminField v-slot="{ control }" label="Duração" :error="errors.durationMinutes" data-field="durationMinutes">
          <AdminDurationInput v-model="draft.durationMinutes" v-bind="control" />
        </AdminField>
      </div>
      <div class="event-form__venue">
        <AdminField v-slot="{ control }" label="Local" :error="errors.venue" data-field="venue">
          <QInput v-model="draft.venue" v-bind="control" placeholder="Salão, chácara, casa…" autocomplete="off" />
        </AdminField>
        <AdminField v-slot="{ control }" label="Pessoas" :error="errors.guestCount" data-field="guestCount">
          <AdminIntegerInput v-model="draft.guestCount" v-bind="control" :max-digits="6" />
        </AdminField>
      </div>
    </section>

    <section class="admin-section" aria-labelledby="event-client">
      <h3 id="event-client" class="admin-section__heading">Cliente</h3>
      <AdminClientPicker ref="clientPicker" v-model="draft.clientId" :error="errors.clientId" />
    </section>

    <section class="admin-section" aria-labelledby="event-address">
      <h3 id="event-address" class="admin-section__heading">Endereço do evento</h3>
      <AdminField v-slot="{ control }" label="Endereço" :error="errors.address">
        <QInput v-model="draft.address" v-bind="control" placeholder="Rua, número e bairro" autocomplete="off" />
      </AdminField>
      <div class="event-form__city">
        <AdminField v-slot="{ control }" label="Cidade" :error="errors.city">
          <QInput v-model="draft.city" v-bind="control" autocomplete="off" />
        </AdminField>
        <AdminField v-slot="{ control }" label="Estado" :error="errors.state">
          <AdminStateSelect v-model="draft.state" v-bind="control" />
        </AdminField>
      </div>
    </section>

    <section class="admin-section" aria-labelledby="event-service">
      <h3 id="event-service" class="admin-section__heading">Serviço</h3>
      <AdminField v-slot="{ control }" label="Drinks" :error="getListError(errors, 'drinks')" data-field="drinks">
        <AdminDrinkPicker v-model="draft.drinks" v-bind="control" />
      </AdminField>
      <div class="event-form__staff">
        <AdminField v-slot="{ control }" label="Barmen" :error="errors.bartenderCount" data-field="bartenderCount">
          <AdminIntegerInput v-model="draft.bartenderCount" v-bind="control" :max-digits="2" />
        </AdminField>
        <AdminField v-slot="{ control }" label="Garçons" :error="errors.waiterCount" data-field="waiterCount">
          <AdminIntegerInput v-model="draft.waiterCount" v-bind="control" :max-digits="2" />
        </AdminField>
        <QToggle v-model="draft.hasDraftBeer" label="Serviço de chopp" color="primary" class="event-form__draft-beer" />
      </div>
    </section>

    <section class="admin-section" aria-labelledby="event-money">
      <h3 id="event-money" class="admin-section__heading">Valores</h3>
      <AdminField v-slot="{ control }" label="Valor bruto" :error="errors.grossAmountCents" class="event-form__gross" data-field="grossAmountCents">
        <AdminMoneyInput v-model="draft.grossAmountCents" v-bind="control" />
      </AdminField>
      <div>
        <AdminField v-slot="{ control }" label="Forma de pagamento" :error="errors.paymentTerms" data-field="paymentTerms">
          <QInput v-model="draft.paymentTerms" v-bind="control" type="textarea" autogrow placeholder="Escreva ou toque em uma sugestão" />
        </AdminField>
        <div class="event-form__suggestions" role="group" aria-label="Sugestões de pagamento">
          <QBtn v-for="suggestion in paymentSuggestions" :key="suggestion.label" :label="suggestion.label" flat color="primary" class="admin-chip" @click="draft.paymentTerms = suggestion.text" />
        </div>
      </div>

      <div v-if="draft.costs.length" class="event-form__costs">
        <div class="event-form__cost event-form__cost-labels" aria-hidden="true"><span>Custo</span><span>Valor</span></div>
        <ul ref="costList">
          <li v-for="(cost, index) in draft.costs" :key="index" class="event-form__cost">
            <AdminField v-slot="{ control }" :label="`Título do custo ${index + 1}`" is-label-hidden :error="errors[`costs.${index}.title`]">
              <QInput v-model="cost.title" v-bind="control" placeholder="Ex.: bebidas" autocomplete="off" />
            </AdminField>
            <AdminField v-slot="{ control }" :label="`Valor do custo ${index + 1}`" is-label-hidden :error="errors[`costs.${index}.amountCents`]">
              <AdminMoneyInput v-model="cost.amountCents" v-bind="control" />
            </AdminField>
            <QBtn :icon="symRoundedClose" flat round size="sm" class="event-form__cost-remove" :aria-label="`Remover custo ${cost.title || index + 1}`" @click="draft.costs.splice(index, 1)" />
          </li>
        </ul>
      </div>
      <QBtn label="Adicionar custo" :icon="symRoundedAdd" flat color="primary" class="event-form__add" @click="addCost" />

      <dl class="event-form__totals admin-number">
        <div><dt>Bruto</dt><dd>{{ formatMoney(draft.grossAmountCents ?? 0) }}</dd></div>
        <div><dt>Custos</dt><dd>{{ formatMoney(costsTotal) }}</dd></div>
        <div class="event-form__profit"><dt>Lucro</dt><dd :class="{ 'text-negative': profit < 0 }">{{ formatMoney(profit) }}</dd></div>
      </dl>
    </section>

    <AdminEventContract v-model:contract="contract" v-model:pending-file="pendingContract" class="admin-section" :event-id="eventId" :event="draft" :is-dirty="isDirty" :store="store" @fill-in="fillIn" />

    <div v-if="eventId" class="admin-section admin-section--danger">
      <QBtn label="Excluir evento" flat color="negative" :loading="isDeleting" @click="remove" />
    </div>
  </AdminPanelForm>
</template>

<style scoped>
/* Each width follows what the field holds. */
.event-form__schedule,
.event-form__venue,
.event-form__city {
  display: grid;
  gap: 0.75rem;
}

.event-form__schedule {
  grid-template-columns: 9.25rem 7rem 8.75rem;
}

.event-form__venue {
  grid-template-columns: minmax(0, 1fr) 5.5rem;
}

.event-form__staff {
  display: grid;
  grid-template-columns: 5.5rem 5.5rem 1fr;
  gap: 0.75rem;
}

/* Lines up with the boxes, below the labels. */
.event-form__draft-beer {
  align-self: end;
  min-height: var(--admin-control-height);
  font-size: 0.875rem;
}

.event-form__suggestions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.375rem;
  margin-top: 0.375rem;
}

.event-form__city {
  grid-template-columns: minmax(0, 1fr) 6.5rem;
}

.event-form__gross {
  width: 9.25rem;
}

.event-form__costs ul {
  display: grid;
  gap: 0.5rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.event-form__cost {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 8.5rem 2rem;
  gap: 0.5rem;
  align-items: start;
}

.event-form__cost-labels {
  margin-bottom: 0.3125rem;
  font-size: 0.8125rem;
  font-weight: 550;
  line-height: 1.35;
}

.event-form__cost-remove {
  width: 2rem;
  height: 2rem;
  min-height: 0;
  margin-top: 0.25rem;
  color: var(--admin-muted);
}

.event-form__add {
  justify-self: start;
  margin: -0.375rem 0 -0.375rem -0.75rem;
  padding-inline: 0.75rem;
}

.event-form__totals {
  display: grid;
  grid-template-columns: auto auto 1fr;
  gap: 0.25rem 2rem;
  margin: 0;
  padding: 0.75rem 1rem;
  border-radius: 10px;
  background: var(--admin-background);
}

.event-form__totals dt {
  color: var(--admin-muted);
  font-size: 0.75rem;
}

.event-form__totals dd {
  margin: 0;
  font-size: 0.9375rem;
  font-weight: 600;
  white-space: nowrap;
}

.event-form__profit {
  text-align: right;
}

.event-form__profit dd {
  font-size: 1.125rem;
  font-weight: 700;
  line-height: 1.3;
}

@media (max-width: 699px) {
  .event-form__schedule {
    grid-template-columns: 9.25rem minmax(0, 1fr) 7.125rem;
    gap: 0.5rem;
  }

  /* Typing is enough here, and the three fields need the space. */
  .event-form__schedule :deep(.time-input .q-field__append) {
    display: none;
  }

  .event-form__totals {
    grid-template-columns: 1fr 1fr;
    gap: 0.5rem 1rem;
  }

  .event-form__profit {
    grid-column: 1 / -1;
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    padding-top: 0.5rem;
    border-top: 1px solid var(--admin-line);
  }
}
</style>
