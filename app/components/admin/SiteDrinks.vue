<script setup lang="ts">
import type { AdminSite } from '#shared/types/admin'
import { formatFocus } from '#shared/utils/images'

defineProps<{ site: AdminSite }>()

const { data: drinks, status, error, refresh } = useFetch('/api/admin/drinks', { lazy: true })
</script>

<template>
  <AdminSiteTextCard section="drinks" :site="site" />
  <AdminSiteListCard
    v-slot="{ item, location }"
    v-model:items="drinks"
    title="Drinks"
    add-label="Novo drink"
    empty-text="Sem drinks, a carta e o “Monte o seu” somem do site."
    endpoint="/api/admin/drinks"
    :get-name="drink => drink.name"
    :status="status"
    :error="error"
    @refresh="refresh()"
  >
    <NuxtLink :to="location" aria-current-value="false" class="drink-row" :class="{ 'drink-row--hidden': item.isHidden }">
      <AdminImageThumb :image="item.image" :focus="formatFocus(item)" class="drink-row__photo" />
      <span class="drink-row__text">
        <strong>{{ item.name }}</strong>
        <span class="admin-muted">{{ item.style }}</span>
      </span>
      <span v-if="item.isHidden" class="admin-badge admin-badge--warning">Oculto</span>
    </NuxtLink>
  </AdminSiteListCard>

  <AdminItemPanel v-slot="{ item, close }" :items="drinks" new-title="Novo drink" edit-title="Editar drink">
    <AdminDrinkForm :key="item?.id" :drink="item" @close="close" />
  </AdminItemPanel>
</template>

<style scoped>
.drink-row {
  display: flex;
  align-items: center;
  gap: 0.875rem;
  padding: 0.5rem 0.25rem;
  color: inherit;
  text-decoration: none;
}

.drink-row:hover strong {
  text-decoration: underline;
  text-underline-offset: 0.2em;
}

.drink-row:focus-visible {
  outline: 2px solid var(--q-primary);
  outline-offset: -2px;
  border-radius: 6px;
}

.drink-row__photo {
  width: 2.75rem;
  height: 3.4375rem;
}

.drink-row--hidden .drink-row__photo {
  opacity: 0.45;
}

.drink-row__text {
  flex: 1;
  display: grid;
  min-width: 0;
  line-height: 1.4;
  overflow-wrap: anywhere;
}

.drink-row__text strong {
  font-weight: 650;
}

.drink-row__text span {
  font-size: 0.875rem;
}
</style>
