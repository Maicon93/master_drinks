<script setup lang="ts">
import type { AdminSite } from '#shared/types/admin'
import { formatFocus } from '#shared/utils/images'

defineProps<{ site: AdminSite }>()

const { data: photos, status, error, refresh } = useFetch('/api/admin/gallery', { lazy: true })
</script>

<template>
  <AdminSiteTextCard section="gallery" :site="site" />
  <AdminSiteListCard
    v-slot="{ item, location }"
    v-model:items="photos"
    title="Fotos"
    add-label="Nova foto"
    empty-text="Sem fotos, esta parte some do site, junto com o link do menu."
    endpoint="/api/admin/gallery"
    layout="grid"
    :get-name="photo => photo.alt"
    :status="status"
    :error="error"
    @refresh="refresh()"
  >
    <NuxtLink :to="location" aria-current-value="false" class="photo-card" :aria-label="`Editar foto: ${item.alt}`">
      <AdminImageThumb :image="item.image" :focus="formatFocus(item)" class="photo-card__photo" />
    </NuxtLink>
  </AdminSiteListCard>

  <AdminItemPanel v-slot="{ item, close }" :items="photos" new-title="Nova foto" edit-title="Editar foto">
    <AdminGalleryPhotoForm :key="item?.id" :photo="item" @close="close" />
  </AdminItemPanel>
</template>

<style scoped>
.photo-card {
  display: block;
}

.photo-card:focus-visible {
  outline: 3px solid var(--q-primary);
  outline-offset: -3px;
}

.photo-card__photo {
  width: 100%;
  aspect-ratio: 4 / 3;
  border-radius: 0;
}

.photo-card:hover .photo-card__photo {
  filter: brightness(1.08);
}
</style>
