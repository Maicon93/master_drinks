<script setup lang="ts">
/** Standard form field: a fixed label above the control and the error or hint right below it. */
const props = defineProps<{ label: string, error?: string, hint?: string, isRequired?: boolean, isLabelHidden?: boolean }>()

const id = useId()
const messageId = `${id}-message`
const message = computed(() => props.error ?? props.hint)

/** To bind to a Quasar field, or to a component built on one. */
const control = computed(() => ({
  'for': id,
  'outlined': true,
  'dense': true,
  'error': !!props.error,
  'noErrorIcon': true,
  'hideBottomSpace': true,
  'aria-describedby': message.value ? messageId : undefined,
  'aria-required': props.isRequired || undefined,
}))
</script>

<template>
  <div class="field" :data-invalid="error ? '' : undefined">
    <label :for="id" :class="isLabelHidden ? 'admin-visually-hidden' : 'field__label'">
      {{ label }}<span v-if="isRequired" class="field__required" aria-hidden="true"> *</span>
    </label>
    <slot :control="control" />
    <p v-if="message" :id="messageId" class="field__message" :class="{ 'field__message--error': error }">{{ message }}</p>
  </div>
</template>

<style scoped>
.field {
  min-width: 0;
}

.field__label {
  display: block;
  margin-bottom: 0.3125rem;
  font-size: 0.8125rem;
  font-weight: 550;
  line-height: 1.35;
}

.field__required {
  color: var(--admin-muted);
}

.field__message {
  margin: 0.25rem 0 0;
  color: var(--admin-muted);
  font-size: 0.75rem;
  line-height: 1.35;
}

.field__message--error {
  color: var(--q-negative);
  font-weight: 550;
}
</style>
