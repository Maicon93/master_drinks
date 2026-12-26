<script setup lang="ts">
import type { AdminGalleryPhoto } from '#shared/types/admin'
import type { SiteImage } from '#shared/types/content'
import { galleryPhotoSchema } from '#shared/schemas/content'
import { useItemForm } from '~/admin/useItemForm'

const props = defineProps<{ photo: AdminGalleryPhoto | null }>()
const emit = defineEmits<{ close: [] }>()

const { id, image: initialImage = null, ...fields } = props.photo ?? {}
const draft = ref({ imageId: null as string | null, alt: '', caption: null as string | null, focusX: 50, focusY: 50, ...fields })
const image = ref<SiteImage | null>(initialImage)
const isUploading = ref(false)

const { errors, isSaving, isDeleting, save, remove } = useItemForm({
  schema: galleryPhotoSchema,
  getValue: () => draft.value,
  endpoint: '/api/admin/gallery',
  id,
  anchor: '#events',
  onDone: () => emit('close'),
})

function setImage(uploaded: SiteImage) {
  Object.assign(draft.value, { imageId: uploaded.id, focusX: 50, focusY: 50 })
}
</script>

<template>
  <AdminPanelForm :is-saving="isSaving || isUploading" @save="save(id ? 'Foto salva.' : 'Foto adicionada.')" @close="emit('close')">
    <section class="admin-section">
      <AdminImageInput v-model:image="image" v-model:is-uploading="isUploading" kind="photo" label="Foto" :error="errors.imageId" is-required @uploaded="setImage">
        <!-- Rows of the mosaic crop the photos to about this shape. -->
        <AdminFocusPicker v-if="image" v-model:focus-x="draft.focusX" v-model:focus-y="draft.focusY" :image="image" :ratio="image.width / image.height * 1.4" />
      </AdminImageInput>
      <AdminField v-slot="{ control }" label="Descrição da foto" :error="errors.alt" hint="Diga o que aparece nela. É lida em voz alta para quem não enxerga." is-required>
        <QInput v-model="draft.alt" v-bind="control" type="textarea" autogrow placeholder="Ex.: Noivos brindando com drinks de morango" />
      </AdminField>
      <AdminField v-slot="{ control }" label="Legenda" :error="errors.caption" hint="Escrita por cima da foto. Pode ficar vazia.">
        <QInput v-model="draft.caption" v-bind="control" autocomplete="off" />
      </AdminField>
    </section>
    <div v-if="id" class="admin-section admin-section--danger">
      <QBtn label="Excluir foto" flat color="negative" :loading="isDeleting" @click="remove({ title: 'Excluir foto?', message: 'A foto sai do site. Não dá para desfazer.' }, 'Foto excluída.')" />
    </div>
  </AdminPanelForm>
</template>
