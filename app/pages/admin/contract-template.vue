<script setup lang="ts">
import { useSidePanel } from '~/admin/useSidePanel'

definePageMeta({ layout: 'admin', middleware: 'admin' })
useHead({ title: 'Contrato' })

const template = useFetch('/api/admin/contract-template', { lazy: true })
const company = useFetch('/api/admin/company', { lazy: true })
const { openId, closePanel } = useSidePanel('company')

const status = computed(() => [template, company].some(({ status }) => status.value === 'error') ? 'error' : template.status.value)

function retry() {
  template.refresh()
  company.refresh()
}
</script>

<template>
  <div>
    <AdminContractTemplateForm
      v-if="template.data.value && company.data.value"
      :text="template.data.value.text"
      :default-text="template.data.value.defaultText"
      :company="company.data.value"
    />
    <div v-else class="admin-page">
      <AdminPageHeader title="Contrato" />
      <AdminLoadState :status="status" :error="template.error.value ?? company.error.value" :has-data="false" @retry="retry" />
    </div>
    <AdminSidePanel :is-open="openId !== null" title="Dados da empresa" @close="closePanel">
      <AdminCompanyForm v-if="company.data.value" :company="company.data.value" @close="closePanel" />
      <AdminLoadState v-else status="pending" :has-data="false" />
    </AdminSidePanel>
  </div>
</template>
