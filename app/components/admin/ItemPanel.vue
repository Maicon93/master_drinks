<script setup lang="ts" generic="Item extends { id: string }">
import { NEW_ITEM, useSidePanel } from '~/admin/useSidePanel'

/** Side panel that creates or edits an item of a list the page already has: `?edit=<id>` or `?edit=new`. */
const props = defineProps<{
  items: Item[] | null | undefined
  newTitle: string
  editTitle: string
}>()
defineSlots<{ default: (props: { item: Item | null, close: () => Promise<void> }) => unknown }>()

const { openId, closePanel } = useSidePanel('edit')

/** What the panel shows. It outlives the address, so the content stays in place while it slides away. */
const shown = shallowRef<{ id: string, item: Item | null }>()
const isMissing = computed(() => openId.value !== null && !!props.items && openId.value !== NEW_ITEM && !props.items.some(item => item.id === openId.value))

watch([openId, () => props.items], ([id, items]) => {
  // The first version found stays: the list may refresh while the form is open.
  if (!id || !items || shown.value?.id === id) return
  const item = items.find(candidate => candidate.id === id) ?? null
  if (item || id === NEW_ITEM) shown.value = { id, item }
}, { immediate: true })
</script>

<template>
  <AdminSidePanel :is-open="openId !== null" :title="(openId ?? shown?.id) === NEW_ITEM ? newTitle : editTitle" @close="closePanel" @hide="shown = undefined">
    <slot v-if="shown" :item="shown.item" :close="closePanel" />
    <p v-else-if="isMissing" class="item-panel__missing" role="alert">Este item não existe mais.</p>
    <AdminLoadState v-else status="pending" :has-data="false" />
  </AdminSidePanel>
</template>

<style scoped>
.item-panel__missing {
  margin: 0;
  padding: 4rem 1rem;
  text-align: center;
}
</style>
