<script setup lang="ts">
defineProps<{ title: string }>()
</script>

<template>
  <header class="page-header">
    <h1 class="admin-title page-header__title">{{ title }}</h1>
    <div class="page-header__actions"><slot /></div>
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
  gap: 0.5rem;
}
</style>
