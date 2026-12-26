<script setup lang="ts">
import type { AdminSite } from '#shared/types/admin'
import { formatFocus } from '#shared/utils/images'

defineProps<{ site: AdminSite }>()

const { data: eventTypes, status, error, refresh } = useFetch('/api/admin/event-types', { lazy: true })
</script>

<template>
  <AdminSiteTextCard section="eventTypes" :site="site" />
  <AdminSiteListCard
    v-slot="{ item, location }"
    v-model:items="eventTypes"
    title="Tipos de evento"
    add-label="Novo tipo"
    empty-text="Sem tipos de evento, esta parte some do site, junto com o link do menu."
    endpoint="/api/admin/event-types"
    layout="grid"
    :get-name="eventType => eventType.name"
    :status="status"
    :error="error"
    @refresh="refresh()"
  >
    <NuxtLink :to="location" aria-current-value="false" class="type-card">
      <AdminImageThumb :image="item.image" :focus="formatFocus(item)" class="type-card__photo" />
      <strong>{{ item.name }}</strong>
    </NuxtLink>
  </AdminSiteListCard>

  <AdminItemPanel v-slot="{ item, close }" :items="eventTypes" new-title="Novo tipo de evento" edit-title="Editar tipo de evento">
    <AdminEventTypeForm :key="item?.id" :event-type="item" @close="close" />
  </AdminItemPanel>
</template>

<style scoped>
.type-card {
  display: block;
  color: inherit;
  text-decoration: none;
}

.type-card:focus-visible {
  outline: 3px solid var(--q-primary);
  outline-offset: -3px;
}

.type-card__photo {
  width: 100%;
  aspect-ratio: 4 / 3;
  border-radius: 0;
}

.type-card strong {
  display: block;
  padding: 0.625rem 0.75rem 0;
  font-weight: 650;
}
</style>
