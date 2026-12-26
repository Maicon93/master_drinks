<script setup lang="ts">
import {
  symRoundedAccountCircle, symRoundedCalendarMonth, symRoundedDescription, symRoundedGroup, symRoundedHome, symRoundedInventory2, symRoundedLiquor, symRoundedOpenInNew, symRoundedWeb,
} from '@quasar/extras/material-symbols-rounded'

useHead({
  titleTemplate: title => title ? `${title} | Administração` : 'Administração',
  meta: [
    { name: 'robots', content: 'noindex' },
    { name: 'theme-color', content: '#171412' },
    { name: 'color-scheme', content: 'light' },
  ],
})

const route = useRoute()

const links = [
  { to: '/admin', label: 'Início', icon: symRoundedHome },
  { to: '/admin/events', label: 'Agenda', icon: symRoundedCalendarMonth },
  { to: '/admin/clients', label: 'Clientes', icon: symRoundedGroup },
  { to: '/admin/contract-template', label: 'Contrato', icon: symRoundedDescription },
  { to: '/admin/beverages', label: 'Bebidas', icon: symRoundedLiquor },
  { to: '/admin/packages', label: 'Pacotes', icon: symRoundedInventory2 },
  { to: '/admin/site', label: 'Site', icon: symRoundedWeb },
]

function isActive(to: string) {
  return to === '/admin' ? route.path.replace(/\/$/, '') === to : route.path.startsWith(to)
}
</script>

<template>
  <div class="shell">
    <aside class="shell__menu">
      <NuxtLink to="/admin" class="shell__logo">
        <img src="/images/logo-white.png" alt="Master Drink's" width="512" height="104">
      </NuxtLink>
      <nav aria-label="Administração" class="shell__nav">
        <NuxtLink
          v-for="link in links"
          :key="link.to"
          :to="link.to"
          class="shell__link"
          :class="{ 'shell__link--active': isActive(link.to) }"
          :aria-current="isActive(link.to) ? 'page' : undefined"
        >
          <QIcon :name="link.icon" size="22px" />{{ link.label }}
        </NuxtLink>
        <a class="shell__link shell__link--site" href="/" target="_blank" rel="noopener" aria-label="Ver o site, abre em nova aba">
          <QIcon :name="symRoundedOpenInNew" size="22px" />Ver o site
        </a>
        <NuxtLink to="/admin/account" class="shell__link shell__link--account" :class="{ 'shell__link--active': isActive('/admin/account') }" :aria-current="isActive('/admin/account') ? 'page' : undefined">
          <QIcon :name="symRoundedAccountCircle" size="22px" />Conta
        </NuxtLink>
      </nav>
    </aside>
    <main class="shell__main">
      <slot />
    </main>
    <AdminEventPanel />
  </div>
</template>

<style scoped>
.shell {
  display: flex;
  min-height: 100vh;
}

.shell__menu {
  position: sticky;
  top: 0;
  flex: none;
  width: 14.5rem;
  height: 100vh;
  padding: 1.5rem 0.75rem;
  background: #171412;
  color: #fff;
}

.shell__logo {
  display: block;
  margin: 0 0.75rem 2rem;
}

.shell__logo img {
  display: block;
  width: 9rem;
  height: auto;
}

.shell__link {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  min-height: 2.875rem;
  margin-bottom: 0.25rem;
  padding: 0 0.75rem;
  border-radius: 8px;
  color: #cfc8c0;
  font-weight: 550;
  text-decoration: none;
}

.shell__link:hover {
  background: rgb(255 255 255 / 8%);
  color: #fff;
}

.shell__link--active,
.shell__link--active:hover {
  background: #fff;
  color: #171412;
}

.shell__link:focus-visible,
.shell__logo:focus-visible {
  outline: 2px solid #fff;
  outline-offset: -4px;
}

.shell__link--active:focus-visible {
  outline-color: #171412;
}

.shell__main {
  flex: 1;
  min-width: 0;
}

/* On phones the menu becomes a bar at the bottom, within reach of the thumb. */
@media (max-width: 899px) {
  .shell {
    flex-direction: column;
    padding-bottom: calc(4rem + env(safe-area-inset-bottom));
  }

  .shell__menu {
    position: fixed;
    top: auto;
    bottom: 0;
    z-index: 100;
    width: 100%;
    height: auto;
    padding: 0 0 env(safe-area-inset-bottom);
  }

  .shell__logo {
    display: none;
  }

  .shell__nav {
    display: grid;
    grid-template-columns: repeat(7, minmax(0, 1fr));
  }

  /* The pages of the site have their own link to it, and the header of every page has the one of the account. */
  .shell__link--site,
  .shell__link--account {
    display: none;
  }

  .shell__link {
    flex-direction: column;
    justify-content: center;
    gap: 0.125rem;
    height: 4rem;
    margin: 0;
    padding: 0;
    border-radius: 0;
    font-size: 0.65625rem;
  }

  .shell__link--active,
  .shell__link--active:hover {
    background: none;
    box-shadow: inset 0 3px #fff;
    color: #fff;
  }

  .shell__link--active:focus-visible {
    outline-color: #fff;
  }
}
</style>
