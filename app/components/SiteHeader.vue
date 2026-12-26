<script setup lang="ts">
import { quoteMessage } from '~/utils/whatsapp'

const { content, getWhatsappUrl } = useLanding()

/** Sections without anything to show are not on the page. */
const links = [
  { label: 'Drinks', href: '#drinks', isShown: content.drinks.items.length > 0 },
  { label: 'Histórias', href: '#events', isShown: content.gallery.photos.length > 0 },
  { label: 'Eventos', href: '#event-types', isShown: content.eventTypes.items.length > 0 },
].filter(link => link.isShown)
const quoteLink = content.quote.plans.length ? '#quote' : getWhatsappUrl(quoteMessage)

const isScrolled = ref(false)
const isMenuOpen = ref(false)
const menuButton = useTemplateRef('menuButton')

function updateScrolled() {
  isScrolled.value = window.scrollY > 24
}

function closeMenu() {
  isMenuOpen.value = false
}

function closeMenuFromKeyboard() {
  if (!isMenuOpen.value) return
  closeMenu()
  menuButton.value?.focus()
}

onMounted(() => {
  updateScrolled()
  window.addEventListener('scroll', updateScrolled, { passive: true })
})

onBeforeUnmount(() => window.removeEventListener('scroll', updateScrolled))
</script>

<template>
  <header
    class="site-header"
    :class="{ 'site-header--solid': isScrolled || isMenuOpen }"
    @keydown.esc="closeMenuFromKeyboard"
  >
    <div class="site-header__bar container">
      <a class="site-header__logo" href="#main" aria-label="Master Drink's, ir para o início" @click="closeMenu">
        <img src="/images/logo-white.png" alt="" width="512" height="104">
      </a>

      <button
        ref="menuButton"
        class="site-header__toggle"
        type="button"
        aria-controls="site-menu"
        :aria-expanded="isMenuOpen"
        @click="isMenuOpen = !isMenuOpen"
      >
        {{ isMenuOpen ? 'Fechar' : 'Menu' }}
      </button>

      <nav
        id="site-menu"
        class="site-header__menu"
        :class="{ 'site-header__menu--open': isMenuOpen }"
        aria-label="Menu principal"
      >
        <a v-for="link in links" :key="link.href" :href="link.href" @click="closeMenu">{{ link.label }}</a>
        <a class="site-header__quote" :href="quoteLink" @click="closeMenu">Orçamento</a>
      </nav>
    </div>
  </header>
</template>

<style scoped>
.site-header {
  position: fixed;
  inset: 0 0 auto;
  z-index: 10;
  border-bottom: 1px solid transparent;
  transition: background-color 0.25s, border-color 0.25s;
}

.site-header--solid {
  border-color: var(--line);
  background: var(--ink);
}

.site-header__bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: var(--header-height);
}

.site-header__logo img {
  width: 12rem;
  height: auto;
}

.site-header__menu {
  display: flex;
  align-items: center;
  gap: 2.25rem;
  font-size: 0.9375rem;
  font-weight: 500;
}

.site-header__menu a {
  padding-block: 0.625rem;
  text-decoration: none;
  text-underline-offset: 0.4em;
}

.site-header__menu a:hover {
  text-decoration: underline;
}

.site-header__menu .site-header__quote {
  padding-inline: 1.25rem;
  border: 1px solid var(--white);
  border-radius: 2px;
}

.site-header__menu .site-header__quote:hover {
  background: var(--white);
  color: var(--ink);
  text-decoration: none;
}

.site-header__toggle {
  display: none;
  min-width: 3rem;
  min-height: 3rem;
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  font: 600 0.9375rem var(--font-body);
  text-align: right;
  cursor: pointer;
}

@media (max-width: 759px) {
  .site-header__logo img {
    width: 10rem;
  }

  .site-header__toggle {
    display: block;
  }

  .site-header__menu {
    display: none;
    position: absolute;
    inset: 100% 0 auto;
    flex-direction: column;
    align-items: stretch;
    gap: 0;
    padding: 0.5rem var(--gutter) 2rem;
    border-bottom: 1px solid var(--line);
    background: var(--ink);
    font-family: var(--font-display);
    font-size: 1.75rem;
    font-weight: 400;
  }

  .site-header__menu--open {
    display: flex;
  }

  .site-header__menu .site-header__quote {
    margin-top: 1rem;
    text-align: center;
  }
}
</style>
