<script setup lang="ts">
/** Form that fills a side panel: the fields scroll and the buttons stay in sight. Split the fields into `.admin-section`. */
defineProps<{ isSaving: boolean }>()
defineEmits<{ save: [], close: [] }>()
</script>

<template>
  <form class="panel-form" novalidate @submit.prevent="$emit('save')">
    <div class="panel-form__content">
      <slot />
    </div>
    <footer class="panel-form__footer">
      <QBtn label="Cancelar" flat color="primary" @click="$emit('close')" />
      <QBtn type="submit" label="Salvar" unelevated color="primary" :loading="isSaving" class="panel-form__save" />
    </footer>
  </form>
</template>

<style scoped>
.panel-form {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-height: 0;
}

.panel-form__content {
  flex: 1;
  min-height: 0;
  padding: 0 1.5rem;
  overflow-y: auto;
  overscroll-behavior: contain;
}

.panel-form__footer {
  flex: none;
  display: flex;
  justify-content: flex-end;
  gap: 0.5rem;
  padding: 0.75rem 1.5rem;
  border-top: 1px solid var(--admin-line);
}

.panel-form__save {
  min-width: 7rem;
}

@media (max-width: 699px) {
  .panel-form__content {
    padding-inline: 1rem;
  }

  .panel-form__footer {
    padding: 0.75rem 1rem calc(0.75rem + env(safe-area-inset-bottom));
  }

  .panel-form__footer > .q-btn {
    flex: 1;
    min-height: 2.75rem;
  }
}
</style>
