<script setup lang="ts">
import type { SiteImage } from '#shared/types/content'
import type { ImageKind } from '#shared/utils/images'
import { symRoundedUpload } from '@quasar/extras/material-symbols-rounded'
import { getErrorMessage } from '~/admin/feedback'
import { ImageProblem, uploadImage } from '~/admin/images'

/**
 * Sends an image as soon as it is chosen or dropped. The site only changes when the form is saved.
 * The default slot shows the current image.
 */
const props = defineProps<{ kind: ImageKind, label: string, error?: string, hint?: string, isRequired?: boolean }>()
const emit = defineEmits<{ uploaded: [image: SiteImage, isOpaque: boolean] }>()
const image = defineModel<SiteImage | null>('image', { required: true })
/** The form waits for the image before saving. */
const isUploading = defineModel<boolean>('isUploading', { default: false })

const input = useTemplateRef('input')
const problem = ref<string>()
const warning = ref<string | null>(null)
const isDraggingOver = ref(false)
const labelId = useId()
const messageId = useId()

const accept = computed(() => props.kind === 'bottle' ? 'image/png,image/webp' : 'image/jpeg,image/png,image/webp')
const errorMessage = computed(() => problem.value ?? props.error)

async function send(file: File | undefined) {
  if (!file || isUploading.value) return
  problem.value = undefined
  warning.value = null
  isUploading.value = true
  try {
    const uploaded = await uploadImage(file, props.kind)
    image.value = uploaded.image
    warning.value = uploaded.warning
    emit('uploaded', uploaded.image, uploaded.isOpaque)
  }
  catch (error) {
    problem.value = error instanceof ImageProblem ? error.message : getErrorMessage(error)
  }
  finally {
    isUploading.value = false
  }
}

function choose(event: Event) {
  const element = event.target as HTMLInputElement
  const file = element.files?.[0]
  // Lets the same file be chosen again.
  element.value = ''
  send(file)
}

function drop(event: DragEvent) {
  isDraggingOver.value = false
  send(event.dataTransfer?.files[0])
}
</script>

<template>
  <div class="image-input" :data-invalid="errorMessage ? '' : undefined" role="group" :aria-labelledby="labelId" :aria-describedby="messageId">
    <span :id="labelId" class="image-input__label">{{ label }}<span v-if="isRequired" class="image-input__required" aria-hidden="true"> *</span></span>
    <div
      class="image-input__box"
      :class="{ 'image-input__box--over': isDraggingOver, 'image-input__box--error': errorMessage }"
      @dragover.prevent="isDraggingOver = true"
      @dragleave="isDraggingOver = false"
      @drop.prevent="drop"
    >
      <slot v-if="image" />
      <p v-else class="image-input__empty">Arraste a imagem para cá ou escolha no aparelho.</p>
      <div class="image-input__actions">
        <QBtn :label="image ? 'Trocar imagem' : 'Escolher imagem'" :icon="symRoundedUpload" outline color="primary" :loading="isUploading" @click="input?.click()" />
        <input ref="input" type="file" class="admin-visually-hidden" tabindex="-1" aria-hidden="true" :accept="accept" @change="choose">
      </div>
    </div>
    <div :id="messageId" aria-live="polite">
      <p v-if="errorMessage" class="image-input__message image-input__message--error">{{ errorMessage }}</p>
      <p v-if="warning" class="image-input__message image-input__message--warning">{{ warning }}</p>
      <p v-if="!errorMessage && !warning && hint" class="image-input__message">{{ hint }}</p>
    </div>
  </div>
</template>

<style scoped>
.image-input__label {
  display: block;
  margin-bottom: 0.3125rem;
  font-size: 0.8125rem;
  font-weight: 550;
  line-height: 1.35;
}

.image-input__required {
  color: var(--admin-muted);
}

.image-input__box {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 0.75rem;
  padding: 0.75rem;
  border: 1px solid var(--admin-control-line);
  border-radius: var(--admin-control-radius);
  transition: border-color 0.15s, background-color 0.15s;
}

.image-input__box--over {
  border-color: var(--q-primary);
  background: var(--admin-background);
}

.image-input__box--error {
  border-color: var(--q-negative);
}

.image-input__empty {
  margin: 0;
  padding: 1.25rem 0 0.5rem;
  color: var(--admin-muted);
  font-size: 0.875rem;
  text-align: center;
}

.image-input__actions {
  position: relative;
  display: flex;
  justify-content: center;
}

.image-input__message {
  margin: 0.25rem 0 0;
  color: var(--admin-muted);
  font-size: 0.75rem;
  line-height: 1.35;
}

.image-input__message--error {
  color: var(--q-negative);
  font-weight: 550;
}

.image-input__message--warning {
  color: var(--q-warning);
  font-weight: 550;
}
</style>
