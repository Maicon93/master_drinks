<script setup lang="ts">
import { symRoundedClose } from '@quasar/extras/material-symbols-rounded'

/** Panel that slides in from the right. The page that uses it decides when it is open, usually with `useSidePanel`. */
defineProps<{ isOpen: boolean, title: string }>()
const emit = defineEmits<{
  /** The user wants to close it. */
  close: []
  /** It is out of sight, so the content can go away. */
  hide: []
}>()

const titleId = useId()
const transitionDuration = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 240
</script>

<template>
  <QDialog
    :model-value="isOpen"
    position="right"
    maximized
    no-route-dismiss
    :transition-duration="transitionDuration"
    :aria-labelledby="titleId"
    @update:model-value="emit('close')"
    @hide="emit('hide')"
  >
    <div class="side-panel">
      <header class="side-panel__header">
        <h2 :id="titleId" class="side-panel__title">{{ title }}</h2>
        <QBtn :icon="symRoundedClose" flat round aria-label="Fechar" @click="emit('close')" />
      </header>
      <slot />
    </div>
  </QDialog>
</template>

<style scoped>
/* Quasar makes a maximized dialog as wide as the screen. */
.side-panel {
  display: flex;
  flex-direction: column;
  width: 34rem !important;
  max-width: 100% !important;
  overflow: hidden;
  background: var(--admin-surface);
  box-shadow: -1rem 0 3rem rgb(0 0 0 / 18%);
}

.side-panel__header {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.75rem 0.75rem 0.75rem 1.5rem;
  border-bottom: 1px solid var(--admin-line);
}

.side-panel__title {
  margin: 0;
  font-size: 1.125rem;
  font-weight: 650;
  line-height: 1.3;
}

@media (max-width: 699px) {
  .side-panel {
    width: 100vw !important;
  }

  .side-panel__header {
    padding-left: 1rem;
  }
}
</style>
