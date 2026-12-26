<script setup lang="ts">
import type { CompanyData } from '#shared/schemas/client'
import { companySchema } from '#shared/schemas/client'
import { focusField } from '~/admin/focusField'
import { useItemForm } from '~/admin/useItemForm'

/** What identifies the company in the contracts. */
const props = defineProps<{ company: CompanyData, startField?: string }>()
const emit = defineEmits<{ close: [], saved: [] }>()

const draft = ref({ ...props.company })
const { errors, isSaving, save, canLeave } = useItemForm({
  schema: companySchema,
  getValue: () => draft.value,
  endpoint: '/api/admin',
  id: 'company',
  // Over an event it has no address of its own.
  panel: props.startField ? 'event' : 'company',
  onDone: () => {
    emit('saved')
    emit('close')
  },
})
defineExpose({ canLeave })

onMounted(() => props.startField && focusField(props.startField))
</script>

<template>
  <AdminPanelForm :is-saving="isSaving" @save="save('Dados da empresa salvos.')" @close="emit('close')">
    <section class="admin-section">
      <p class="admin-hint">Saem nos contratos, na parte do CONTRATADO. Ficam só no administrativo, nunca no site.</p>
      <AdminField v-slot="{ control }" label="Razão social" :error="errors.name" data-field="name">
        <QInput v-model="draft.name" v-bind="control" autocomplete="off" />
      </AdminField>
      <AdminField v-slot="{ control }" label="CNPJ" :error="errors.document" class="company-form__document" data-field="document">
        <AdminDocumentInput v-model="draft.document" v-bind="control" type="cnpj" />
      </AdminField>
      <AdminField v-slot="{ control }" label="Endereço" :error="errors.address" hint="Como deve sair no contrato, com a cidade se quiser." data-field="address">
        <QInput v-model="draft.address" v-bind="control" placeholder="Rua, número, bairro" autocomplete="off" />
      </AdminField>
    </section>
    <section class="admin-section" aria-labelledby="company-representative">
      <h3 id="company-representative" class="admin-section__heading">Representante legal</h3>
      <div class="company-form__pair">
        <AdminField v-slot="{ control }" label="Nome" :error="errors.representativeName" data-field="representativeName">
          <QInput v-model="draft.representativeName" v-bind="control" autocomplete="off" />
        </AdminField>
        <AdminField v-slot="{ control }" label="CPF" :error="errors.representativeDocument" data-field="representativeDocument">
          <AdminDocumentInput v-model="draft.representativeDocument" v-bind="control" type="cpf" />
        </AdminField>
      </div>
    </section>
    <section class="admin-section">
      <AdminField v-slot="{ control }" label="Cidade da assinatura" :error="errors.signatureCity" hint="Aparece antes da data, no fim do contrato. Pode ser trocada ao gerar cada um." data-field="signatureCity">
        <QInput v-model="draft.signatureCity" v-bind="control" placeholder="Ex.: Cidade/UF" autocomplete="off" />
      </AdminField>
    </section>
  </AdminPanelForm>
</template>

<style scoped>
.company-form__document {
  width: 12rem;
}

.company-form__pair {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 9.75rem;
  gap: 0.75rem;
}

@media (max-width: 699px) {
  .company-form__pair {
    grid-template-columns: minmax(0, 1fr);
  }

  .company-form__pair > :last-child {
    width: 9.75rem;
  }
}
</style>
