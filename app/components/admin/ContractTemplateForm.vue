<script setup lang="ts">
import type { CompanyData } from '#shared/schemas/client'
import type { ContractData } from '#shared/utils/contract'
import { symRoundedApartment } from '@quasar/extras/material-symbols-rounded'
import { contractTemplateSchema } from '#shared/schemas/event'
import { contractConditions, contractTokenGroups, renderContract } from '#shared/utils/contract'
import { formatShortDate, getToday } from '#shared/utils/dates'
import { confirmAction, notifyError, notifySuccess } from '~/admin/feedback'
import { sampleContracts } from '~/admin/sampleContracts'
import { useSidePanel } from '~/admin/useSidePanel'
import { useUnsavedChanges } from '~/admin/useUnsavedChanges'
import { useValidation } from '~/admin/useValidation'

const props = defineProps<{ text: string, defaultText: string, company: CompanyData }>()

const text = ref(props.text)
const { isDirty, markSaved } = useUnsavedChanges(() => text.value, null)
const { errors, validate } = useValidation(contractTemplateSchema, () => ({ text: text.value }))
const isSaving = ref(false)
const editor = useTemplateRef<{ getNativeElement: () => HTMLTextAreaElement }>('editor')
const { getPanelLocation: getCompanyLocation } = useSidePanel('company')

const missingCompanyData = computed(() => Object.values(props.company).filter(value => !value).length)

const { data: events } = useFetch('/api/admin/events', { lazy: true, default: () => [] })
const eventOptions = computed(() => [
  { value: 'company', label: 'Exemplo: empresa, com chopp' },
  { value: 'person', label: 'Exemplo: pessoa física, sem chopp' },
  ...events.value.toReversed().map(event => ({ value: event.id, label: `${event.title} (${formatShortDate(event.date)})` })),
])
const selectedId = ref('company')
const selected = shallowRef<Pick<ContractData, 'event' | 'client'>>(sampleContracts.company)
const isSample = computed(() => selectedId.value in sampleContracts)

watch(selectedId, async (id) => {
  if (id === 'company' || id === 'person') {
    selected.value = sampleContracts[id]
    return
  }
  try {
    const [event, clients] = await Promise.all([$fetch(`/api/admin/events/${id}`), $fetch('/api/admin/clients')])
    if (selectedId.value === id) selected.value = { event, client: clients.find(client => client.id === event.clientId) ?? null }
  }
  catch (error) {
    notifyError(error)
    selectedId.value = 'company'
  }
})

const preview = computed(() => renderContract(text.value, { ...selected.value, company: props.company, signatureDate: null, today: getToday() }))

/** Puts text at the cursor. What was selected goes between the two parts. */
async function insert(before: string, after = '', placeholder = '') {
  const element = editor.value!.getNativeElement()
  const { selectionStart, selectionEnd } = element
  const inside = text.value.slice(selectionStart, selectionEnd) || placeholder
  text.value = text.value.slice(0, selectionStart) + before + inside + after + text.value.slice(selectionEnd)
  await nextTick()
  element.focus()
  const start = selectionStart + before.length
  element.setSelectionRange(after ? start : start + inside.length, start + inside.length)
}

function insertCondition(name: string) {
  return insert(`{{se ${name}}}`, '{{fim}}', 'texto')
}

const formats = [
  { mark: '*texto*', result: 'negrito' },
  { mark: '# texto', result: 'título do contrato' },
  { mark: '## texto', result: 'linha abaixo do título' },
  { mark: '### texto', result: 'título de uma parte' },
  { mark: '- texto', result: 'item de lista' },
  { mark: '> texto', result: 'bloco com barra ao lado, usado nas partes' },
  { mark: '>> texto', result: 'alinhado à direita' },
  { mark: '| nome | detalhe', result: 'linha de tabela' },
  { mark: 'Assinaturas:', result: 'os dois blocos de assinatura' },
  { mark: 'Rodapé:', result: 'o que se repete no pé de cada página' },
]

async function restore() {
  if (!await confirmAction({
    title: 'Voltar ao texto original?',
    message: 'O texto da tela será trocado pelo contrato original. Só vale depois de salvar.',
    confirmLabel: 'Trocar',
  })) return
  text.value = props.defaultText
}

async function save() {
  const data = validate()
  if (!data) return
  isSaving.value = true
  try {
    text.value = (await $fetch('/api/admin/contract-template', { method: 'PUT', body: data })).text
    markSaved()
    notifySuccess('Modelo salvo.')
  }
  catch (error) {
    notifyError(error)
  }
  finally {
    isSaving.value = false
  }
}
</script>

<template>
  <form class="admin-page" novalidate @submit.prevent="save">
    <AdminPageHeader title="Contrato">
      <QBtn type="submit" label="Salvar" unelevated color="primary" :loading="isSaving" />
    </AdminPageHeader>
    <QCard class="admin-card template__company">
      <QIcon :name="symRoundedApartment" size="28px" class="admin-muted" />
      <div>
        <h2 class="admin-subtitle">Dados da empresa</h2>
        <p class="template__hint admin-muted">{{ company.name ?? 'Razão social, CNPJ, endereço e representante que saem no contrato.' }}</p>
      </div>
      <span v-if="missingCompanyData" class="admin-badge admin-badge--warning">{{ missingCompanyData === 1 ? 'Falta 1 dado' : `Faltam ${missingCompanyData} dados` }}</span>
      <QBtn :to="getCompanyLocation('edit')" label="Editar" outline color="primary" aria-label="Editar dados da empresa" />
    </QCard>
    <div class="template">
      <QCard class="admin-card template__card">
        <h2 class="admin-subtitle">Texto</h2>
        <p class="template__hint admin-muted">O que está entre chaves é trocado pelos dados do evento, do cliente e da empresa.</p>
        <details class="template__help">
          <summary>Dados que você pode inserir</summary>
          <p>Toque em um para colocar onde está o cursor.</p>
          <div v-for="group in contractTokenGroups" :key="group.title" class="template__group" role="group" :aria-label="group.title">
            <strong>{{ group.title }}</strong>
            <QBtn v-for="item in group.tokens" :key="item.token" :label="item.label" flat color="primary" class="admin-chip" @click="insert(`{{${item.token}}}`)" />
          </div>
        </details>
        <details class="template__help">
          <summary>Partes que só aparecem às vezes</summary>
          <p>Selecione um trecho e toque em quando ele deve aparecer:</p>
          <div class="template__group">
            <QBtn v-for="condition in contractConditions" :key="condition.name" :label="condition.label" flat color="primary" class="admin-chip" @click="insertCondition(condition.name)" />
          </div>
          <p v-pre>Para escrever outra coisa quando não for o caso, use {{senão}} antes de {{fim}}. Para juntar dois casos, use “e”: {{se garçom e chopp}}.</p>
        </details>
        <details class="template__help">
          <summary>Títulos, negrito e tabela</summary>
          <dl>
            <div v-for="format in formats" :key="format.mark"><dt>{{ format.mark }}</dt><dd>{{ format.result }}</dd></div>
          </dl>
        </details>
        <AdminField v-slot="{ control }" label="Texto do contrato" :error="errors.text">
          <QInput ref="editor" v-model="text" v-bind="control" type="textarea" rows="30" input-class="template__textarea" />
        </AdminField>
        <QBtn v-if="text.trim() !== defaultText.trim()" label="Voltar ao texto original" flat color="primary" class="template__restore" @click="restore" />
      </QCard>

      <QCard class="admin-card template__card">
        <h2 class="admin-subtitle">Prévia</h2>
        <AdminField v-slot="{ control }" label="Preencher com" class="template__source">
          <QSelect v-model="selectedId" v-bind="control" :options="eventOptions" emit-value map-options options-dense />
        </AdminField>
        <QBanner v-if="preview.unknown.length" rounded class="template__warning" role="status">
          Isto não existe e não vai funcionar: {{ preview.unknown.join(', ') }}
        </QBanner>
        <QBanner v-if="preview.missing.length" rounded class="template__warning" role="status">
          Vão sair em branco: {{ preview.missing.map(field => field.label).join(', ') }}
        </QBanner>
        <AdminContractPreview :contract="preview" />
        <QBtn v-if="!isSample && !isDirty" :href="`/api/admin/events/${selectedId}/contract-draft`" target="_blank" label="Abrir em PDF" outline color="primary" />
        <p v-else class="template__hint admin-muted">{{ isSample ? 'Escolha um evento para abrir o PDF.' : 'Salve o texto para abrir o PDF.' }}</p>
      </QCard>
    </div>
  </form>
</template>

<style scoped>
.template__company {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem 1rem;
  margin-bottom: 1rem;
  padding: 1rem 1.25rem;
}

.template__company > div {
  flex: 1;
  min-width: 11rem;
}

.template {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  align-items: start;
  gap: 1rem;
}

.template__card {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 1rem;
  padding: 1.25rem 1rem;
}

.template__hint {
  margin: 0;
  font-size: 0.875rem;
}

.template__group {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.375rem;
}

.template__group strong {
  width: 100%;
  font-size: 0.8125rem;
  font-weight: 600;
}

.template__group + .template__group {
  margin-top: 0.75rem;
}

.template__help {
  border: 1px solid var(--admin-line);
  border-radius: 10px;
  padding: 0.625rem 0.875rem;
  font-size: 0.875rem;
}

.template__help summary {
  font-weight: 600;
  cursor: pointer;
}

.template__help p {
  margin: 0.625rem 0;
}

.template__help dl {
  display: grid;
  gap: 0.25rem;
  margin: 0.625rem 0 0;
}

.template__help dl > div {
  display: grid;
  grid-template-columns: 9rem 1fr;
}

.template__help dt {
  font-family: ui-monospace, monospace;
  font-size: 0.8125rem;
}

.template__help dd {
  margin: 0;
}

.template__source {
  max-width: 24rem;
}

.template__restore {
  justify-self: start;
  margin-left: -0.75rem;
}

.template :deep(.template__textarea) {
  line-height: 1.5;
}

.template__warning {
  background: #fbf0d9;
  color: #5c3c00;
}

@media (max-width: 999px) {
  .template {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
