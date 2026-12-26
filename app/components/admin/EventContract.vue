<script setup lang="ts">
import type { EventDetails } from '#shared/types/admin'
import type { CompanyData } from '#shared/schemas/client'
import type { ContractEvent, MissingField } from '#shared/utils/contract'
import { symRoundedChevronRight, symRoundedClose, symRoundedDescription, symRoundedPictureAsPdf } from '@quasar/extras/material-symbols-rounded'
import { renderContract } from '#shared/utils/contract'
import { getToday, isValidDate } from '#shared/utils/dates'
import { getContractProblem, uploadContract } from '~/admin/contracts'
import { confirmAction, notifyError, notifySuccess } from '~/admin/feedback'
import { useNestedPanel } from '~/admin/useNestedPanel'

const props = defineProps<{ eventId?: string, event: ContractEvent & { clientId: string | null }, isDirty: boolean, store: () => Promise<string | null> }>()
const emit = defineEmits<{
  /** The user wants to fill in something of the event or of its client. `resume` goes back to the contract. */
  fillIn: [field: MissingField, resume: () => void]
}>()
const contract = defineModel<EventDetails['contract']>('contract', { required: true })
const pendingFile = defineModel<File | null>('pendingFile', { required: true })

const input = useTemplateRef('input')
const isBusy = ref(false)
const isDialogOpen = ref(false)
/** What the generated contract would leave blank. */
const missingFields = ref<MissingField[]>([])
const signatureDate = ref('')
const signatureCity = ref<string | null>(null)
const draftUrl = computed(() => {
  const query = new URLSearchParams()
  if (isValidDate(signatureDate.value)) query.set('signatureDate', signatureDate.value)
  if (signatureCity.value?.trim()) query.set('signatureCity', signatureCity.value.trim())
  return `/api/admin/events/${props.eventId}/contract-draft${query.size ? `?${query}` : ''}`
})

const fileName = computed(() => contract.value?.fileName ?? pendingFile.value?.name)
const fileSize = computed(() => {
  const bytes = contract.value?.size ?? pendingFile.value?.size ?? 0
  return bytes < 1024 * 1024 ? `${Math.ceil(bytes / 1024)} KB` : `${(bytes / 1024 / 1024).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} MB`
})

async function run(action: () => Promise<void>) {
  isBusy.value = true
  try {
    await action()
  }
  catch (error) {
    notifyError(error)
  }
  finally {
    isBusy.value = false
  }
}

async function choose(event: Event) {
  const element = event.target as HTMLInputElement
  const file = element.files?.[0]
  // Lets the same file be chosen again.
  element.value = ''
  if (!file) return
  const problem = getContractProblem(file)
  if (problem) return notifyError(problem)
  if (!props.eventId) {
    pendingFile.value = file
    return
  }
  const id = props.eventId
  await run(async () => {
    contract.value = (await uploadContract(id, file)).contract
    notifySuccess('Contrato enviado.')
  })
}

async function remove() {
  if (!props.eventId) {
    pendingFile.value = null
    return
  }
  const isConfirmed = await confirmAction({
    title: 'Remover contrato?',
    message: 'O arquivo PDF será apagado. Não dá para desfazer.',
    confirmLabel: 'Remover',
  })
  if (!isConfirmed) return
  await run(async () => {
    await $fetch(`/api/admin/events/${props.eventId}/contract`, { method: 'DELETE' as const })
    contract.value = null
    notifySuccess('Contrato removido.')
  })
}

async function prepareDraft() {
  // The PDF is made from what is stored, so pending edits are saved first.
  if (props.isDirty && !await props.store()) return
  await run(async () => {
    const [template, clients, companyData] = await Promise.all([
      $fetch('/api/admin/contract-template'),
      $fetch('/api/admin/clients'),
      $fetch('/api/admin/company'),
    ])
    company.value = companyData
    signatureCity.value ??= companyData.signatureCity
    missingFields.value = renderContract(template.text, {
      event: props.event,
      client: clients.find(client => client.id === props.event.clientId) ?? null,
      company: companyData,
      signatureDate: null,
      signatureCity: signatureCity.value,
      today: getToday(),
    }).missing
    isDialogOpen.value = true
  })
}

/** The dialog leaves first, because it holds the focus. */
const pendingField = ref<MissingField | null>(null)
function fillIn(field: MissingField) {
  pendingField.value = field
  isDialogOpen.value = false
}

function afterDialog() {
  const field = pendingField.value
  pendingField.value = null
  if (!field) return
  if (field.source !== 'company') return emit('fillIn', field, prepareDraft)
  openCompany(field.field)
}

const company = ref<CompanyData | null>(null)
const companyForm = useTemplateRef<{ canLeave: () => Promise<boolean> }>('companyForm')
const { isOpen: isCompanyOpen, content: companyField, open: openCompany, close: closeCompany, clear: clearCompany } = useNestedPanel<string>(companyForm)
</script>

<template>
  <section aria-labelledby="event-contract">
    <h3 id="event-contract" class="admin-section__heading">Contrato</h3>

    <div class="contract__file">
      <QIcon :name="symRoundedPictureAsPdf" size="24px" class="contract__icon" />
      <div class="contract__name">
        <template v-if="fileName">
          <strong>{{ fileName }}</strong>
          <span class="admin-muted">{{ fileSize }}{{ contract ? '' : ', será enviado ao salvar' }}</span>
        </template>
        <span v-else class="admin-muted">Nenhum PDF anexado</span>
      </div>
      <QBtn v-if="contract" :href="`/api/admin/events/${eventId}/contract`" target="_blank" label="Ver" flat color="primary" class="contract__action" aria-label="Ver PDF" />
      <QBtn :label="fileName ? 'Trocar' : 'Anexar PDF'" flat color="primary" class="contract__action" :aria-label="fileName ? 'Trocar PDF' : undefined" :loading="isBusy" @click="input?.click()" />
      <QBtn v-if="fileName" :icon="symRoundedClose" flat round size="sm" class="contract__remove" aria-label="Remover PDF" :disable="isBusy" @click="remove" />
    </div>
    <QBtn v-if="eventId" :label="isDirty ? 'Salvar e gerar contrato do modelo' : 'Gerar contrato do modelo'" :icon="symRoundedDescription" outline color="primary" class="contract__generate" :disable="isBusy" @click="prepareDraft" />
    <input ref="input" type="file" accept="application/pdf" hidden aria-label="PDF do contrato" @change="choose">

    <QDialog v-model="isDialogOpen" aria-labelledby="contract-dialog" @hide="afterDialog">
      <QCard class="contract__dialog">
        <h2 id="contract-dialog" class="admin-subtitle">Gerar contrato</h2>
        <div v-if="missingFields.length" class="contract__missing">
          <p>Falta preencher. Toque para completar, ou gere assim mesmo e a linha sai em branco:</p>
          <ul>
            <li v-for="field in missingFields" :key="`${field.source}.${field.field}`">
              <button type="button" @click="fillIn(field)">{{ field.label }}<QIcon :name="symRoundedChevronRight" size="20px" class="admin-muted" /></button>
            </li>
          </ul>
        </div>
        <p v-else>Todos os dados do contrato estão preenchidos.</p>
        <div class="contract__signature">
          <AdminField v-slot="{ control }" label="Cidade da assinatura">
            <QInput v-model="signatureCity" v-bind="control" maxlength="120" autocomplete="off" />
          </AdminField>
          <AdminField v-slot="{ control }" label="Data da assinatura">
            <AdminDateInput v-model="signatureDate" v-bind="control" />
          </AdminField>
        </div>
        <p class="admin-hint">Sem a data, fica a linha para preencher à mão. O PDF abre em outra aba e não é anexado ao evento: depois de assinado, use “{{ fileName ? 'Trocar' : 'Anexar PDF' }}”.</p>
        <div class="contract__dialog-actions">
          <QBtn v-close-popup label="Cancelar" flat color="primary" />
          <QBtn v-close-popup :href="draftUrl" target="_blank" :label="missingFields.length ? 'Gerar mesmo assim' : 'Abrir PDF'" unelevated color="primary" />
        </div>
      </QCard>
    </QDialog>

    <AdminSidePanel :is-open="isCompanyOpen" title="Dados da empresa" @close="closeCompany" @hide="clearCompany">
      <AdminCompanyForm v-if="company && companyField" ref="companyForm" :company="company" :start-field="companyField" @saved="prepareDraft" @close="closeCompany" />
    </AdminSidePanel>
  </section>
</template>

<style scoped>
.contract__file {
  display: flex;
  align-items: center;
  gap: 0.25rem;
  min-height: 3.25rem;
  padding: 0.375rem 0.375rem 0.375rem 0.75rem;
  border: 1px solid var(--admin-line);
  border-radius: 10px;
}

.contract__icon {
  color: var(--admin-muted);
}

.contract__name {
  flex: 1;
  display: grid;
  min-width: 0;
  margin-left: 0.375rem;
  font-size: 0.875rem;
  line-height: 1.35;
}

.contract__name strong {
  overflow: hidden;
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.contract__name strong + span {
  font-size: 0.75rem;
}

.contract__action {
  padding-inline: 0.625rem;
}

.contract__remove {
  width: 2rem;
  height: 2rem;
  min-height: 0;
  color: var(--admin-muted);
}

.contract__generate {
  justify-self: start;
}

.contract__dialog {
  width: 28rem;
  padding: 1.25rem;
  border-radius: 12px;
}

.contract__dialog h2 {
  margin-bottom: 0.75rem;
}

.contract__missing ul {
  margin: 0 0 1rem;
  padding: 0;
  border: 1px solid var(--admin-line);
  border-radius: 10px;
  list-style: none;
}

.contract__missing li + li {
  border-top: 1px solid var(--admin-line);
}

.contract__missing button {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  min-height: 2.5rem;
  padding: 0.375rem 0.5rem 0.375rem 0.75rem;
  border: 0;
  border-radius: 10px;
  background: none;
  color: inherit;
  font: inherit;
  font-size: 0.875rem;
  text-align: left;
  cursor: pointer;
}

.contract__missing button:hover {
  background: rgb(0 0 0 / 3%);
}

.contract__missing button:focus-visible {
  outline: 2px solid var(--q-primary);
  outline-offset: -2px;
}

.contract__signature {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 9.25rem;
  gap: 0.75rem;
  margin-bottom: 0.75rem;
}

.contract__dialog-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 0.5rem;
  margin-top: 1rem;
}

@media (max-width: 699px) {
  .contract__signature {
    grid-template-columns: minmax(0, 1fr);
  }

  .contract__signature > :last-child {
    width: 9.75rem;
  }
}
</style>
