<script setup lang="ts">
import '@fontsource-variable/bodoni-moda/opsz.css'
import { getErrorMessage } from '~/admin/feedback'
import { useValidation } from '~/admin/useValidation'
import { loginSchema } from '#shared/schemas/account'
import { getImageUrl } from '#shared/utils/images'
import { getAdminRedirect } from '#shared/utils/adminRedirect'

definePageMeta({ layout: false, middleware: 'admin' })
useHead({
  title: "Entrar | Master Drink's",
  meta: [
    { name: 'robots', content: 'noindex' },
    { name: 'theme-color', content: '#0d0c0b' },
    { name: 'color-scheme', content: 'light' },
  ],
})

// The photo of the landing page, in one of the sizes that the build generates.
const photo = `url("${getImageUrl({ id: 'hero', path: '/images/hero-bar.jpg', width: 2688, height: 1512, widths: [] }, 1440)}")`

const route = useRoute()

const form = reactive({ email: '', password: '' })
const { errors, validate } = useValidation(loginSchema, () => ({ ...form }))
const isSending = ref(false)
const failure = ref('')

async function send() {
  if (isSending.value) return
  failure.value = ''
  const body = validate()
  if (!body) return
  isSending.value = true
  try {
    await $fetch('/api/admin/login', { method: 'POST', body })
    await navigateTo(getAdminRedirect(route.query.next), { replace: true })
  }
  catch (error) {
    failure.value = getErrorMessage(error)
  }
  finally {
    isSending.value = false
  }
}
</script>

<template>
  <div class="login">
    <div class="login__brand" :style="{ '--photo': photo }">
      <img src="/images/logo-white.png" alt="Master Drink's" width="512" height="104" class="login__logo">
    </div>
    <main class="login__content">
      <div class="login__box">
        <h1 class="login__title">Entrar</h1>
        <p class="login__subtitle">Acesse a administração da Master Drink's.</p>
        <form class="login__form" novalidate @submit.prevent="send">
          <AdminField v-slot="{ control }" label="E-mail" :error="errors.email">
            <QInput v-model="form.email" v-bind="control" type="email" name="email" autocomplete="username" autocapitalize="none" autofocus />
          </AdminField>
          <AdminField v-slot="{ control }" label="Senha" :error="errors.password">
            <AdminPasswordInput v-model="form.password" v-bind="control" name="password" autocomplete="current-password" />
          </AdminField>
          <p v-if="failure" class="admin-warning login__failure" role="alert">{{ failure }}</p>
          <QBtn type="submit" label="Entrar" unelevated color="primary" :loading="isSending" class="login__submit" />
        </form>
        <a href="/" class="login__site">Voltar ao site</a>
      </div>
    </main>
  </div>
</template>

<style scoped>
.login {
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(26rem, 1fr);
  min-height: 100vh;
  min-height: 100svh;
}

.login__brand {
  padding: 3rem;
  background:
    linear-gradient(200deg, rgb(13 12 11 / 15%) 30%, rgb(13 12 11 / 80%)),
    linear-gradient(rgb(13 12 11 / 55%), transparent 35%),
    #0d0c0b var(--photo) 74% center / cover;
}

.login__logo {
  display: block;
  width: 13rem;
  height: auto;
}

.login__content {
  display: grid;
  align-items: center;
  justify-items: center;
  padding: 2rem 1.5rem;
}

.login__box {
  width: 100%;
  max-width: 23rem;
}

.login__title {
  margin: 0;
  font-family: 'Bodoni Moda Variable', 'Bodoni 72', Didot, serif;
  font-size: 2.75rem;
  font-weight: 500;
  line-height: 1.1;
  letter-spacing: normal;
}

.login__subtitle {
  margin: 0.5rem 0 2rem;
  color: var(--admin-muted);
}

.login__form {
  display: grid;
  gap: 1.125rem;
}

.login__failure {
  background: #fbe9e7;
  color: #8c1d18;
  font-weight: 550;
}

.login__submit {
  min-height: 2.875rem;
  margin-top: 0.375rem;
}

.login__site {
  display: inline-block;
  margin-top: 1rem;
  padding-block: 0.625rem;
  color: var(--admin-muted);
  font-size: 0.875rem;
}

@media (max-width: 899px) {
  .login {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: auto 1fr;
  }

  .login__brand {
    display: flex;
    align-items: flex-end;
    min-height: 11.5rem;
    padding: 1.5rem;
    background-position: center 35%;
  }

  .login__logo {
    width: 10.5rem;
  }

  .login__content {
    align-items: start;
    padding-block: 2rem;
  }

  .login__title {
    font-size: 2.25rem;
  }

  .login__subtitle {
    margin-bottom: 1.5rem;
  }
}
</style>
