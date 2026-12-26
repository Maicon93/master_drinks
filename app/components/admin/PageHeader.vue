<script setup lang="ts">
import { symRoundedAccountCircle } from '@quasar/extras/material-symbols-rounded'

defineProps<{ title: string }>()
</script>

<template>
  <header class="page-header">
    <h1 class="admin-title page-header__title">{{ title }}</h1>
    <div class="page-header__actions">
      <slot />
      <QBtn to="/admin/account" :icon="symRoundedAccountCircle" flat round color="primary" aria-label="Conta" class="page-header__account" />
    </div>
  </header>
</template>

<style scoped>
.page-header {
  position: sticky;
  top: 0;
  z-index: 10;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  min-height: 4.5rem;
  margin-bottom: 0.5rem;
  background: var(--admin-background);
}

.page-header__title {
  flex: 1;
  min-width: 0;
  overflow-wrap: anywhere;
}

.page-header__actions {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

/* On phones the menu at the bottom has no room for it. */
@media (min-width: 900px) {
  .page-header__account {
    display: none;
  }
}
</style>
