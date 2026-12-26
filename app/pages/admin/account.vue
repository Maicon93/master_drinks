<script setup lang="ts">
import { confirmAction, notifyError, notifySuccess } from '~/admin/feedback'
import { useValidation } from '~/admin/useValidation'
import { MIN_PASSWORD_LENGTH, passwordChangeSchema } from '#shared/schemas/account'

definePageMeta({ layout: 'admin', middleware: 'admin' })
useHead({ title: 'Conta' })

const { data, status, error, refresh } = useFetch('/api/admin/account', { lazy: true })

const emptyForm = { currentPassword: '', newPassword: '', confirmation: '' }
const form = reactive({ ...emptyForm })
const { errors, validate } = useValidation(passwordChangeSchema, () => ({ ...form }))
const isSaving = ref(false)
const isLeaving = ref(false)

async function changePassword() {
  if (isSaving.value) return
  const body = validate()
  if (!body) return
  isSaving.value = true
  try {
    await $fetch('/api/admin/password', { method: 'PUT', body })
    Object.assign(form, emptyForm)
    notifySuccess('Senha trocada. Os outros aparelhos precisam entrar de novo.')
  }
  catch (failure) {
    notifyError(failure)
  }
  finally {
    isSaving.value = false
  }
}

async function leave(path: '/api/admin/logout' | '/api/admin/logout-everywhere') {
  if (isLeaving.value) return
  isLeaving.value = true
  try {
    await $fetch(path, { method: 'POST' })
  }
  catch (failure) {
    // Without a session there is nothing left to end.
    if ((failure as { status?: number }).status !== 401) {
      isLeaving.value = false
      return notifyError(failure)
    }
  }
  // A full load, so nothing of the admin stays in memory.
  window.location.replace('/admin/login')
}

async function leaveEverywhere() {
  const isConfirmed = await confirmAction({
    title: 'Sair de todos os aparelhos?',
    message: 'Todos os computadores e celulares, inclusive este, vão precisar entrar de novo.',
    confirmLabel: 'Sair de todos',
  })
  if (isConfirmed) await leave('/api/admin/logout-everywhere')
}
</script>

<template>
  <div class="admin-page account">
    <AdminPageHeader title="Conta" />
    <AdminLoadState :status="status" :error="error" :has-data="!!data" @retry="refresh()">
      <div v-if="data" class="admin-stack">
        <QCard class="admin-card account__card">
          <h2 class="admin-subtitle">Seu acesso</h2>
          <p class="account__text">Você entrou com <strong>{{ data.email }}</strong>.</p>
          <div class="account__actions">
            <QBtn label="Sair" outline color="primary" :disable="isLeaving" @click="leave('/api/admin/logout')" />
            <QBtn label="Sair de todos os aparelhos" flat color="negative" :disable="isLeaving" @click="leaveEverywhere" />
          </div>
        </QCard>

        <QCard class="admin-card account__card">
          <h2 class="admin-subtitle">Trocar a senha</h2>
          <p class="account__text admin-muted">Os outros aparelhos vão precisar entrar de novo.</p>
          <form class="account__form" novalidate @submit.prevent="changePassword">
            <!-- Tells password managers which account this is. -->
            <input :value="data.email" type="text" name="email" autocomplete="username" readonly hidden>
            <AdminField v-slot="{ control }" label="Senha atual" :error="errors.currentPassword" data-field="currentPassword">
              <AdminPasswordInput v-model="form.currentPassword" v-bind="control" autocomplete="current-password" />
            </AdminField>
            <AdminField
              v-slot="{ control }"
              label="Senha nova"
              :error="errors.newPassword"
              :hint="`Use pelo menos ${MIN_PASSWORD_LENGTH} caracteres.`"
              data-field="newPassword"
            >
              <AdminPasswordInput v-model="form.newPassword" v-bind="control" autocomplete="new-password" />
            </AdminField>
            <AdminField v-slot="{ control }" label="Repita a senha nova" :error="errors.confirmation" data-field="confirmation">
              <AdminPasswordInput v-model="form.confirmation" v-bind="control" autocomplete="new-password" />
            </AdminField>
            <QBtn type="submit" label="Trocar a senha" unelevated color="primary" :loading="isSaving" class="account__submit" />
          </form>
        </QCard>
      </div>
    </AdminLoadState>
  </div>
</template>

<style scoped>
.account__card {
  padding: 1.25rem;
}

.account__text {
  margin: 0.5rem 0 0;
  line-height: 1.5;
  overflow-wrap: anywhere;
}

.account__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-top: 1rem;
}

.account__form {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 1rem;
  max-width: 24rem;
  margin-top: 1.25rem;
}

.account__submit {
  justify-self: start;
}
</style>
