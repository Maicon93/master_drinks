<script setup lang="ts">
import type { SiteSection } from '#shared/schemas/content'
import type { AdminSite } from '#shared/types/admin'
import { siteSections } from '~/admin/siteSections'
import { useSidePanel } from '~/admin/useSidePanel'

/** Edits the texts of a part of the site over the current page: `?section=<name>`. */
const props = defineProps<{ site: AdminSite | null | undefined }>()

const { openId, closePanel } = useSidePanel('section')
const section = computed(() => openId.value && Object.hasOwn(siteSections, openId.value) ? openId.value as SiteSection : null)

/** Outlives the address, so the content stays in place while the panel slides away. */
const shown = shallowRef<{ section: SiteSection, site: AdminSite }>()
watch([section, () => props.site], ([name, site]) => {
  if (name && site && shown.value?.section !== name) shown.value = { section: name, site }
}, { immediate: true })
</script>

<template>
  <AdminSidePanel :is-open="section !== null" :title="section || shown ? siteSections[section ?? shown!.section].title : ''" @close="closePanel" @hide="shown = undefined">
    <AdminSiteTextForm v-if="shown" :key="shown.section" :section="shown.section" :site="shown.site" @close="closePanel" />
    <AdminLoadState v-else status="pending" :has-data="false" />
  </AdminSidePanel>
</template>
