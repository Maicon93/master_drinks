<script setup lang="ts">
import { symRoundedAdd } from '@quasar/extras/material-symbols-rounded'
import { NEW_ITEM, useSidePanel } from '~/admin/useSidePanel'

definePageMeta({ layout: 'admin', middleware: 'admin' })
useHead({ title: 'Bebidas' })

const { getPanelLocation } = useSidePanel('edit')
const { data, status, error, refresh } = useFetch('/api/admin/beverages', { lazy: true })
</script>

<template>
  <div class="admin-page">
    <AdminPageHeader title="Bebidas">
      <QBtn :to="getPanelLocation(NEW_ITEM)" label="Nova bebida" :icon="symRoundedAdd" unelevated color="primary" />
    </AdminPageHeader>
    <p class="beverages__intro admin-muted">As garrafas que você pode colocar nos <NuxtLink to="/admin/packages">pacotes</NuxtLink>.</p>

    <AdminLoadState :status="status" :error="error" :has-data="!!data" @retry="refresh()">
      <ul v-if="data?.length" class="beverages">
        <li v-for="beverage in data" :key="beverage.id">
          <NuxtLink :to="getPanelLocation(beverage.id)" aria-current-value="false" class="beverages__card">
            <AdminImageThumb :image="beverage.bottle.image" fit="contain" class="beverages__photo" />
            <span class="beverages__text">
              <strong>{{ beverage.name }}</strong>
              <span class="admin-muted">{{ beverage.planNames.join(', ') || 'Fora dos pacotes' }}</span>
              <span v-if="beverage.isOpaque" class="admin-badge admin-badge--warning">Imagem com fundo</span>
            </span>
          </NuxtLink>
        </li>
      </ul>
      <QCard v-else class="admin-card beverages__empty">
        <p>Nenhuma bebida cadastrada. Comece pela garrafa que aparece em mais pacotes.</p>
        <QBtn :to="getPanelLocation(NEW_ITEM)" label="Nova bebida" :icon="symRoundedAdd" outline color="primary" />
      </QCard>
    </AdminLoadState>

    <AdminItemPanel v-slot="{ item, close }" :items="data" new-title="Nova bebida" edit-title="Editar bebida">
      <AdminBeverageForm :key="item?.id" :beverage="item" @close="close" />
    </AdminItemPanel>
  </div>
</template>

<style scoped>
.beverages__intro {
  margin: -0.5rem 0 1.25rem;
}

.beverages__intro a {
  color: var(--admin-text);
  font-weight: 600;
  text-underline-offset: 0.25em;
}

.beverages {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(10.5rem, 1fr));
  gap: 0.875rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.beverages__card {
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
  border: 1px solid var(--admin-line);
  border-radius: 12px;
  background: var(--admin-surface);
  color: inherit;
  text-decoration: none;
  transition: border-color 0.15s;
}

.beverages__card:hover {
  border-color: var(--admin-control-line-hover);
}

.beverages__card:focus-visible {
  outline: 2px solid var(--q-primary);
  outline-offset: 2px;
}

.beverages__photo {
  height: 10rem;
  padding: 0.875rem;
  border-radius: 0;
}

.beverages__text {
  display: grid;
  justify-items: start;
  gap: 0.125rem;
  padding: 0.625rem 0.75rem 0.75rem;
  line-height: 1.35;
  overflow-wrap: anywhere;
}

.beverages__text strong {
  font-size: 0.9375rem;
  font-weight: 650;
}

.beverages__text .admin-muted {
  font-size: 0.8125rem;
}

.beverages__empty {
  display: grid;
  justify-items: center;
  gap: 0.75rem;
  padding: 2.5rem 1rem;
  text-align: center;
}

.beverages__empty p {
  margin: 0;
}

@media (max-width: 699px) {
  .beverages {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.625rem;
  }

  .beverages__photo {
    height: 8.5rem;
  }
}
</style>
