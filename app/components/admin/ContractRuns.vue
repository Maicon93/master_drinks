<script setup lang="ts">
import type { ContractRun } from '#shared/utils/contract'

defineProps<{ runs: ContractRun[] }>()
</script>

<template>
  <template v-for="(run, index) in runs" :key="index"><strong v-if="run.isBold">{{ run.text }}</strong><template v-else>{{ run.text }}</template></template>
</template>
