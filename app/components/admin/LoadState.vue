<script setup lang="ts">
import { getErrorMessage } from '~/admin/feedback'

defineProps<{ status: 'idle' | 'pending' | 'success' | 'error', error?: unknown, hasData: boolean }>()
defineEmits<{ retry: [] }>()
</script>

<template>
  <div v-if="status === 'error'" class="load-state" role="alert">
    <p>{{ getErrorMessage(error) }}</p>
    <QBtn label="Tentar de novo" outline color="primary" @click="$emit('retry')" />
  </div>
  <div v-else-if="!hasData" class="load-state" role="status">
    <QSpinner size="32px" />
    <p>Carregando…</p>
  </div>
  <slot v-else />
</template>

<style scoped>
.load-state {
  display: grid;
  justify-items: center;
  gap: 1rem;
  padding: 4rem 1rem;
  text-align: center;
}

.load-state p {
  margin: 0;
}
</style>
