<script setup lang="ts">
import type { NuxtError } from '#app'

const props = defineProps<{ error: NuxtError }>()

const texts: Record<number, { heading: string, description: string }> = {
  403: { heading: 'Acesso bloqueado', description: 'A administração não está disponível neste endereço.' },
  404: { heading: 'Página não encontrada', description: 'Este endereço não existe ou mudou de lugar.' },
}
const text = computed(() => texts[props.error.statusCode ?? 500]
  ?? { heading: 'Algo deu errado', description: 'Não foi possível abrir a página. Tente de novo em instantes.' })

useHead({ title: () => `${text.value.heading} | Master Drink's` })
</script>

<template>
  <NuxtLayout name="default">
    <main class="error-page container">
      <img src="/images/logo-white.png" alt="Master Drink's" width="512" height="104">
      <h1>{{ text.heading }}</h1>
      <p>{{ text.description }}</p>
      <a class="button" href="/">Voltar ao início</a>
    </main>
  </NuxtLayout>
</template>

<style scoped>
.error-page {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  gap: 1.5rem;
  min-height: 100svh;
}

.error-page img {
  width: 13rem;
  height: auto;
  margin-bottom: 2rem;
}

.error-page h1 {
  font-size: clamp(2.5rem, 7vw, 5rem);
}
</style>
