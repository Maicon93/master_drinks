<script setup lang="ts">
import type { AdminEventType } from '#shared/types/admin'
import type { SiteImage } from '#shared/types/content'
import { eventTypeSchema } from '#shared/schemas/content'
import { useItemForm } from '~/admin/useItemForm'

const props = defineProps<{ eventType: AdminEventType | null }>()
const emit = defineEmits<{ close: [] }>()

const { id, image: initialImage = null, ...fields } = props.eventType ?? {}
const draft = ref({ name: '', inMessage: '', imageId: null as string | null, alt: '', focusX: 50, focusY: 50, ...fields })
const image = ref<SiteImage | null>(initialImage)
const isUploading = ref(false)

const { errors, isSaving, isDeleting, save, remove } = useItemForm({
  schema: eventTypeSchema,
  getValue: () => draft.value,
  endpoint: '/api/admin/event-types',
  id,
  anchor: '#event-types',
  onDone: () => emit('close'),
})

function setImage(uploaded: SiteImage) {
  Object.assign(draft.value, { imageId: uploaded.id, focusX: 50, focusY: 50 })
}
</script>

<template>
  <AdminPanelForm :is-saving="isSaving || isUploading" @save="save(id ? 'Tipo de evento salvo.' : 'Tipo de evento criado.')" @close="emit('close')">
    <section class="admin-section">
      <AdminField v-slot="{ control }" label="Nome" :error="errors.name" hint="Escrito por cima da foto." is-required>
        <QInput v-model="draft.name" v-bind="control" placeholder="Ex.: Formatura" autocomplete="off" :data-autofocus="id ? undefined : ''" />
      </AdminField>
      <AdminField v-slot="{ control }" label="Na mensagem do WhatsApp" :error="errors.inMessage" is-required>
        <QInput v-model="draft.inMessage" v-bind="control" placeholder="Ex.: uma formatura" autocomplete="off" />
      </AdminField>
      <p class="admin-hint event-type-form__message">O cliente envia: “Quero um orçamento da Master Drink's para <strong>{{ draft.inMessage || 'uma formatura' }}</strong>.”</p>
    </section>
    <section class="admin-section">
      <AdminImageInput v-model:image="image" v-model:is-uploading="isUploading" kind="photo" label="Foto" :error="errors.imageId" hint="Prefira uma foto em pé." is-required @uploaded="setImage">
        <AdminFocusPicker v-if="image" v-model:focus-x="draft.focusX" v-model:focus-y="draft.focusY" :image="image" :ratio="3 / 4" />
      </AdminImageInput>
      <AdminField v-slot="{ control }" label="Descrição da foto" :error="errors.alt" hint="Diga o que aparece nela. É lida em voz alta para quem não enxerga." is-required>
        <QInput v-model="draft.alt" v-bind="control" type="textarea" autogrow />
      </AdminField>
    </section>
    <div v-if="id" class="admin-section admin-section--danger">
      <QBtn label="Excluir tipo de evento" flat color="negative" :loading="isDeleting" @click="remove({ title: 'Excluir tipo de evento?', message: `${eventType?.name} sai do site. Não dá para desfazer.` }, 'Tipo de evento excluído.')" />
    </div>
  </AdminPanelForm>
</template>

<style scoped>
.event-type-form__message {
  margin-top: -0.375rem;
}

.event-type-form__message strong {
  color: var(--admin-text);
  font-weight: 600;
}
</style>
