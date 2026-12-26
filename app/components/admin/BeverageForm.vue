<script setup lang="ts">
import type { AdminBeverage } from '#shared/types/admin'
import type { SiteImage } from '#shared/types/content'
import { beverageSchema } from '#shared/schemas/content'
import { useItemForm } from '~/admin/useItemForm'

const props = defineProps<{ beverage: AdminBeverage | null }>()
const emit = defineEmits<{ close: [] }>()

const { id, name = '', alt = null, height = 'regular', imageId = null } = props.beverage ?? {}
const draft = ref({ name, alt, height, imageId: imageId as string | null })
const image = ref<SiteImage | null>(props.beverage?.bottle.image ?? null)
const isOpaque = ref(props.beverage?.isOpaque ?? false)
const isUploading = ref(false)
const planNames = computed(() => props.beverage?.planNames ?? [])

const { errors, isSaving, isDeleting, save, remove } = useItemForm({
  schema: beverageSchema,
  getValue: () => draft.value,
  endpoint: '/api/admin/beverages',
  id,
  anchor: '#quote',
  onDone: () => emit('close'),
})

const heightOptions = [{ label: 'Baixa', value: 'short' }, { label: 'Normal', value: 'regular' }, { label: 'Alta', value: 'tall' }]

function setImage(uploaded: SiteImage, hasBackground: boolean) {
  draft.value.imageId = uploaded.id
  isOpaque.value = hasBackground
}

function confirmRemoval() {
  const plans = new Intl.ListFormat('pt-BR').format(planNames.value)
  remove({
    title: 'Excluir bebida?',
    message: planNames.value.length
      ? `${props.beverage?.name} está em: ${plans}. Se você excluir, ela sai do site e desses pacotes. Não dá para desfazer.`
      : `${props.beverage?.name} será apagada do cadastro. Não dá para desfazer.`,
    // Without it the server refuses, in case a plan got this beverage meanwhile.
    query: planNames.value.length ? { removeFromPlans: 'true' } : undefined,
  }, 'Bebida excluída.')
}
</script>

<template>
  <AdminPanelForm :is-saving="isSaving || isUploading" @save="save(id ? 'Bebida salva.' : 'Bebida criada.')" @close="emit('close')">
    <section class="admin-section">
      <AdminField v-slot="{ control }" label="Nome" :error="errors.name" is-required>
        <QInput v-model="draft.name" v-bind="control" placeholder="Ex.: Vodka Absolut" autocomplete="off" :data-autofocus="id ? undefined : ''" />
      </AdminField>

      <AdminImageInput v-model:image="image" v-model:is-uploading="isUploading" kind="bottle" label="Imagem da garrafa" :error="errors.imageId" hint="PNG ou WebP com a garrafa recortada, sem fundo. As sobras em volta são aparadas sozinhas." is-required @uploaded="setImage">
        <div class="beverage-form__preview">
          <AdminImageThumb v-if="image" :image="image" fit="contain" class="beverage-form__bottle" />
        </div>
      </AdminImageInput>
      <div v-if="isOpaque" class="admin-warning" role="alert">
        <strong>Esta imagem tem fundo.</strong> No site vai aparecer um quadrado em volta da garrafa. O melhor é enviar outra, recortada e sem fundo.
      </div>
    </section>

    <section class="admin-section">
      <div>
        <p id="beverage-height" class="beverage-form__label">Altura no pacote</p>
        <QBtnToggle v-model="draft.height" :options="heightOptions" unelevated color="white" text-color="primary" toggle-color="primary" class="beverage-form__heights" aria-labelledby="beverage-height" />
        <p class="admin-hint beverage-form__hint">Use “Baixa” para latas e garrafas pequenas, para não parecerem do tamanho das outras.</p>
      </div>
      <AdminField v-slot="{ control }" label="Descrição da imagem" :error="errors.alt" hint="Lida em voz alta para quem não enxerga. Se ficar vazia, vale o nome.">
        <QInput v-model="draft.alt" v-bind="control" :placeholder="draft.name" autocomplete="off" />
      </AdminField>
    </section>

    <div v-if="id" class="admin-section admin-section--danger">
      <p v-if="planNames.length" class="admin-hint">Aparece em: {{ planNames.join(', ') }}.</p>
      <QBtn label="Excluir bebida" flat color="negative" :loading="isDeleting" @click="confirmRemoval" />
    </div>
  </AdminPanelForm>
</template>

<style scoped>
.beverage-form__preview {
  display: grid;
  place-items: center;
  border-radius: 6px;
  /* The color of the plan cards, so a background left in the image stands out. */
  background: #1d1a17;
}

.beverage-form__bottle {
  width: 100%;
  height: 13rem;
}

.beverage-form__label {
  margin: 0 0 0.3125rem;
  font-size: 0.8125rem;
  font-weight: 550;
  line-height: 1.35;
}

.beverage-form__heights {
  border: 1px solid var(--admin-control-line);
  border-radius: var(--admin-control-radius);
}

.beverage-form__hint {
  margin-top: 0.25rem;
  font-size: 0.75rem;
}
</style>
