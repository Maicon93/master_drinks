<script setup lang="ts">
import type { AdminDrink } from '#shared/types/admin'
import type { GlassType, SiteImage } from '#shared/types/content'
import { drinkSchema } from '#shared/schemas/content'
import { formatFocus } from '#shared/utils/images'
import { useItemForm } from '~/admin/useItemForm'
import { getListError } from '~/admin/useValidation'

const props = defineProps<{ drink: AdminDrink | null }>()
const emit = defineEmits<{ close: [] }>()

const { id, image: initialImage = null, ingredients = [], ...fields } = props.drink ?? {}
const draft = ref({
  name: '',
  style: '',
  glass: 'highball' as GlassType,
  imageId: null as string | null,
  isNameOnPhoto: false,
  focusX: 50,
  focusY: 50,
  isHidden: false,
  ...fields,
})
/** One per line or separated by commas, which is how people write them. */
const ingredientsText = ref(ingredients.join(', '))
const image = ref<SiteImage | null>(initialImage)
const isUploading = ref(false)
const hasNewName = computed(() => !!id && draft.value.isNameOnPhoto && draft.value.imageId === props.drink?.imageId
  && (draft.value.name !== props.drink?.name || draft.value.style !== props.drink?.style))

const { errors, isSaving, isDeleting, save, remove } = useItemForm({
  schema: drinkSchema,
  getValue: () => ({ ...draft.value, ingredients: ingredientsText.value.split(/[,\n]/).map(text => text.trim()).filter(Boolean) }),
  endpoint: '/api/admin/drinks',
  id,
  anchor: '#drinks',
  onDone: () => emit('close'),
})

const glassOptions: { value: GlassType, label: string }[] = [
  { value: 'highball', label: 'Copo longo' },
  { value: 'lowball', label: 'Copo baixo' },
  { value: 'balloon', label: 'Taça de gin' },
  { value: 'wine', label: 'Taça de vinho' },
  { value: 'martini', label: 'Taça de martini' },
  { value: 'coupe', label: 'Taça coupé' },
  { value: 'hurricane', label: 'Taça hurricane' },
  { value: 'mug', label: 'Caneca' },
]

function setImage(uploaded: SiteImage) {
  Object.assign(draft.value, { imageId: uploaded.id, isNameOnPhoto: false, focusX: 50, focusY: 50 })
}

const previewDrink = computed(() => ({
  id: 'preview',
  name: draft.value.name || 'Nome do drink',
  style: draft.value.style || 'Descrição curta',
  ingredients: [],
  glass: draft.value.glass,
  isNameOnPhoto: draft.value.isNameOnPhoto,
  photo: image.value && { image: image.value, alt: '', focus: formatFocus(draft.value) },
}))
</script>

<template>
  <AdminPanelForm :is-saving="isSaving || isUploading" @save="save(id ? 'Drink salvo.' : 'Drink criado.')" @close="emit('close')">
    <section class="admin-section">
      <AdminField v-slot="{ control }" label="Nome" :error="errors.name" is-required>
        <QInput v-model="draft.name" v-bind="control" autocomplete="off" :data-autofocus="id ? undefined : ''" />
      </AdminField>
      <AdminField v-slot="{ control }" label="Descrição curta" :error="errors.style" is-required>
        <QInput v-model="draft.style" v-bind="control" placeholder="Ex.: Cítrico & clássico" autocomplete="off" />
      </AdminField>
      <p v-if="hasNewName" class="admin-warning" role="status">O nome e a descrição estão escritos dentro da foto e não mudam sozinhos. Troque a foto também.</p>
      <AdminField v-slot="{ control }" label="Ingredientes" :error="getListError(errors, 'ingredients')" hint="Separe com vírgulas." is-required>
        <QInput v-model="ingredientsText" v-bind="control" type="textarea" autogrow placeholder="Ex.: Cachaça, limão taiti, açúcar" />
      </AdminField>
    </section>

    <section class="admin-section">
      <AdminImageInput v-model:image="image" v-model:is-uploading="isUploading" kind="photo" label="Foto" :error="errors.imageId" hint="Prefira uma foto em pé." @uploaded="setImage">
        <AdminFocusPicker v-if="image && !draft.isNameOnPhoto" v-model:focus-x="draft.focusX" v-model:focus-y="draft.focusY" :image="image" :ratio="4 / 5" />
        <AdminImageThumb v-else :image="image" class="drink-form__photo" />
      </AdminImageInput>
      <QToggle v-if="image" v-model="draft.isNameOnPhoto" label="A foto já traz o nome do drink escrito" dense />
      <AdminField v-else v-slot="{ control }" label="Desenho da taça" :error="errors.glass" hint="Aparece enquanto o drink não tem foto." class="drink-form__glass">
        <QSelect v-model="draft.glass" v-bind="control" :options="glassOptions" emit-value map-options options-dense />
      </AdminField>
      <div v-if="!draft.isNameOnPhoto" class="drink-form__preview">
        <p class="admin-hint">Como fica no site</p>
        <DrinkCard :drink="previewDrink" class="drink-form__card" />
      </div>
    </section>

    <section class="admin-section">
      <div>
        <QToggle :model-value="!draft.isHidden" label="Mostrar no site" dense @update:model-value="draft.isHidden = !$event" />
        <p v-if="draft.isHidden" class="admin-hint drink-form__toggle-hint">Ele fica guardado aqui e sai da carta e do “Monte o seu”.</p>
      </div>
    </section>

    <div v-if="id" class="admin-section admin-section--danger">
      <QBtn label="Excluir drink" flat color="negative" :loading="isDeleting" @click="remove({ title: 'Excluir drink?', message: `${drink?.name} sai do site e do “Monte o seu”. Não dá para desfazer. Para tirar só por um tempo, desligue “Mostrar no site”.` }, 'Drink excluído.')" />
    </div>
  </AdminPanelForm>
</template>

<style scoped>
.drink-form__photo {
  justify-self: center;
  width: 10rem;
  aspect-ratio: 4 / 5;
}

.drink-form__glass {
  max-width: 16rem;
}

.drink-form__toggle-hint {
  padding-left: 2.75rem;
}

/* Same colors and fonts of the landing page. */
.drink-form__preview {
  --ink: #0d0c0b;
  --panel: rgb(255 240 222 / 6%);
  --white: #f4ece3;
  --muted: #bdb4a9;
  --font-display: 'Bodoni Moda Variable', 'Bodoni 72', Didot, serif;
  --photo-radius: 0.75rem;
  display: grid;
  justify-items: center;
  gap: 0.5rem;
}

.drink-form__card {
  width: 13rem;
  padding: 0;
  border-radius: var(--photo-radius);
  background: var(--ink);
  color: var(--white);
}

.drink-form__card :deep(:is(h3, p)) {
  margin-block: 0;
  font-family: var(--font-display);
  font-weight: 400;
  line-height: 1.05;
}

.drink-form__card :deep(.drink-card__caption h3) {
  margin-bottom: 3cqi;
}

/* The list of ingredients is right above. */
.drink-form__card :deep(.drink-card__ingredients) {
  display: none;
}
</style>
