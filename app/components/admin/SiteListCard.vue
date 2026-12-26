<script setup lang="ts" generic="Item extends { id: string }">
import { symRoundedAdd } from '@quasar/extras/material-symbols-rounded'
import { useReorder } from '~/admin/useReorder'
import { NEW_ITEM, useSidePanel } from '~/admin/useSidePanel'

/** Card with a list of the site that can be put in order. Each item is shown by the default slot. */
const props = defineProps<{
  title: string
  addLabel: string
  emptyText: string
  getName: (item: Item) => string
  layout?: 'list' | 'grid'
  /** Address of the list in the API. */
  endpoint: string
  status: 'idle' | 'pending' | 'success' | 'error'
  error?: unknown
}>()
const items = defineModel<Item[] | null>('items')
const emit = defineEmits<{ refresh: [] }>()
defineSlots<{ default: (props: { item: Item, location: ReturnType<typeof getPanelLocation> }) => unknown }>()

const { getPanelLocation } = useSidePanel('edit')
const reorder = useReorder(items, props.endpoint, async () => emit('refresh'))
</script>

<template>
  <QCard class="admin-card site-list">
    <div class="site-list__header">
      <h2 class="admin-subtitle">{{ title }} <span v-if="items?.length" class="admin-muted site-list__count">{{ items.length }}</span></h2>
      <QBtn :to="getPanelLocation(NEW_ITEM)" :label="addLabel" :icon="symRoundedAdd" unelevated color="primary" />
    </div>
    <AdminLoadState :status="status" :error="error" :has-data="!!items" @retry="emit('refresh')">
      <AdminSortableList v-if="items?.length" v-slot="{ item }" :items="items" :get-name="getName" :layout="layout" @reorder="reorder">
        <slot :item="item" :location="getPanelLocation(item.id)" />
      </AdminSortableList>
      <p v-else class="site-list__empty admin-muted">{{ emptyText }}</p>
    </AdminLoadState>
  </QCard>
</template>

<style scoped>
.site-list {
  padding: 1.25rem;
}

.site-list__header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  margin-bottom: 1rem;
}

.site-list__count {
  margin-left: 0.25rem;
  font-weight: 500;
}

.site-list__empty {
  margin: 0;
  padding: 1.5rem 0;
  text-align: center;
}

@media (max-width: 699px) {
  .site-list {
    padding: 1rem;
  }
}
</style>
