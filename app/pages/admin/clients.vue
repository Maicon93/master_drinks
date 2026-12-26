<script setup lang="ts">
import { symRoundedAdd, symRoundedChevronRight, symRoundedClose, symRoundedSearch } from '@quasar/extras/material-symbols-rounded'
import { describeClient, searchClients } from '#shared/utils/clients'
import { NEW_ITEM, useSidePanel } from '~/admin/useSidePanel'

definePageMeta({ layout: 'admin', middleware: 'admin' })
useHead({ title: 'Clientes' })

const { getPanelLocation } = useSidePanel('edit')
const { data, status, error, refresh } = useFetch('/api/admin/clients', { lazy: true })

const query = ref<string | null>('')
const found = computed(() => searchClients(data.value ?? [], query.value ?? ''))

function countEvents(amount: number) {
  if (!amount) return 'Sem eventos'
  return amount === 1 ? '1 evento' : `${amount} eventos`
}
</script>

<template>
  <div class="admin-page">
    <AdminPageHeader title="Clientes">
      <QBtn :to="getPanelLocation(NEW_ITEM)" label="Novo cliente" :icon="symRoundedAdd" unelevated color="primary" />
    </AdminPageHeader>
    <AdminLoadState :status="status" :error="error" :has-data="!!data" @retry="refresh()">
      <template v-if="data?.length">
        <AdminField v-slot="{ control }" label="Buscar cliente" is-label-hidden class="clients__search">
          <QInput v-model="query" v-bind="control" type="search" placeholder="Nome, CPF, CNPJ ou telefone" autocomplete="off" clearable :clear-icon="symRoundedClose">
            <template #prepend><QIcon :name="symRoundedSearch" /></template>
          </QInput>
        </AdminField>
        <QCard class="admin-card">
          <ul v-if="found.length" class="clients">
            <li v-for="client in found" :key="client.id">
              <NuxtLink :to="getPanelLocation(client.id)" aria-current-value="false" class="clients__link">
                <span class="clients__text">
                  <strong>{{ client.name }}</strong>
                  <span class="admin-muted admin-number">{{ describeClient(client) || 'Sem documento e sem contato' }}</span>
                </span>
                <span v-if="client.kind === 'company'" class="admin-badge">Empresa</span>
                <span class="clients__count admin-muted">{{ countEvents(client.events.length) }}</span>
                <QIcon :name="symRoundedChevronRight" size="20px" class="admin-muted" />
              </NuxtLink>
            </li>
          </ul>
          <p v-else class="clients__empty" role="status">Nenhum cliente encontrado para “{{ query }}”.</p>
        </QCard>
      </template>
      <QCard v-else class="admin-card clients__empty">
        <p>Nenhum cliente cadastrado. Você também pode criar um cliente enquanto preenche um evento.</p>
        <QBtn :to="getPanelLocation(NEW_ITEM)" label="Novo cliente" :icon="symRoundedAdd" outline color="primary" />
      </QCard>
    </AdminLoadState>

    <AdminItemPanel v-slot="{ item, close }" :items="data" new-title="Novo cliente" edit-title="Editar cliente">
      <AdminClientForm :key="item?.id ?? NEW_ITEM" :client="item" :clients="data ?? []" @close="close" />
    </AdminItemPanel>
  </div>
</template>

<style scoped>
.clients__search {
  max-width: 24rem;
  margin-bottom: 1rem;
}

.clients {
  margin: 0;
  padding: 0;
  list-style: none;
}

.clients li + li {
  border-top: 1px solid var(--admin-line);
}

.clients__link {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  min-height: 4rem;
  padding: 0.625rem 0.75rem 0.625rem 1rem;
  color: inherit;
  text-decoration: none;
}

.clients__link:hover {
  background: rgb(0 0 0 / 3%);
}

.clients__link:focus-visible {
  outline: 2px solid var(--q-primary);
  outline-offset: -2px;
}

.clients__text {
  flex: 1;
  display: grid;
  gap: 0.125rem;
  min-width: 0;
  line-height: 1.35;
  overflow-wrap: anywhere;
}

.clients__text strong {
  font-weight: 650;
}

.clients__text .admin-muted {
  font-size: 0.8125rem;
}

.clients__count {
  width: 5.5rem;
  font-size: 0.8125rem;
  text-align: right;
}

.clients__empty {
  display: grid;
  justify-items: center;
  gap: 0.75rem;
  margin: 0;
  padding: 2.5rem 1rem;
  text-align: center;
}

.clients__empty p {
  margin: 0;
}

@media (max-width: 699px) {
  .clients__search {
    max-width: none;
  }

  .clients__link {
    gap: 0.5rem;
  }

  .clients__link .admin-badge {
    display: none;
  }

  .clients__count {
    width: auto;
  }
}
</style>
