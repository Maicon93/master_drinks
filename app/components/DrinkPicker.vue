<script setup lang="ts">
import { buildMenuMessage } from '~/utils/whatsapp'

const { content, getWhatsappUrl } = useLanding()
const drinks = content.drinks.items

/** Ids of the picked drinks. */
const selected = ref<string[]>([])

const dialog = useTemplateRef('dialog')

/** In the order of the drinks menu, whatever the order of the clicks. */
const selectedNames = computed(() =>
  drinks.filter(drink => selected.value.includes(drink.id)).map(drink => drink.name),
)
const whatsappUrl = computed(() => getWhatsappUrl(buildMenuMessage(selectedNames.value)))
const countLabel = computed(() => {
  const count = selectedNames.value.length
  if (!count) return 'Nenhum drink escolhido'
  return count === 1 ? '1 drink escolhido' : `${count} drinks escolhidos`
})

function close() {
  dialog.value?.close()
}

defineExpose({ open: () => dialog.value?.showModal() })
</script>

<template>
  <dialog ref="dialog" class="picker" aria-labelledby="picker-title" @click.self="close">
    <div class="picker__content">
      <header class="picker__header">
        <h2 id="picker-title">Monte o seu menu</h2>
        <button class="picker__close" type="button" @click="close">Fechar</button>
      </header>

      <ul class="picker__drinks">
        <li v-for="drink in drinks" :key="drink.id">
          <label class="picker__drink">
            <input v-model="selected" class="visually-hidden" type="checkbox" :value="drink.id">
            <DrinkThumbnail :drink="drink" />
            <span class="picker__name">{{ drink.name }}</span>
            <svg class="picker__check" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 12.5L10.5 16L17 8.5" /></svg>
          </label>
        </li>
      </ul>

      <footer class="picker__footer">
        <div class="picker__summary">
          <p class="picker__count" aria-live="polite">{{ countLabel }}</p>
          <p class="picker__names">{{ selectedNames.join(', ') || 'Toque nos drinks que você quer no evento.' }}</p>
        </div>
        <a class="button" :href="whatsappUrl" target="_blank" rel="noopener" @click="close">
          Pedir no WhatsApp<span class="visually-hidden"> (abre em nova aba)</span>
        </a>
      </footer>
    </div>
  </dialog>
</template>

<style scoped>
.picker {
  width: min(66rem, 100vw - 2 * var(--gutter));
  max-width: none;
  max-height: min(48rem, 100dvh - 4rem);
  padding: 0;
  overflow: hidden;
  border: 1px solid var(--line);
  border-radius: var(--photo-radius);
  background: #14120f;
  color: var(--white);
}

.picker[open] {
  display: flex;
}

.picker::backdrop {
  background: rgb(0 0 0 / 72%);
}

.picker__content {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
}

.picker__header,
.picker__footer {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: space-between;
  gap: 1rem 2rem;
  padding: 1.25rem 1.75rem;
}

.picker__header h2 {
  font-size: clamp(1.75rem, 3vw, 2.25rem);
}

.picker__close {
  min-width: 3rem;
  min-height: 3rem;
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  font: 600 0.9375rem var(--font-body);
  cursor: pointer;
}

.picker__drinks {
  display: grid;
  flex: 1;
  grid-template-columns: repeat(3, 1fr);
  gap: 0.75rem;
  min-height: 0;
  padding: 0.375rem 1.75rem 1.5rem;
  overflow-y: auto;
  overscroll-behavior: contain;
}

.picker__drinks li {
  position: relative;
  min-width: 0;
}

.picker__drink {
  display: flex;
  align-items: center;
  gap: 1rem;
  height: 100%;
  padding: 0.5rem 1rem 0.5rem 0.5rem;
  border: 1px solid var(--line);
  border-radius: var(--photo-radius);
  cursor: pointer;
  transition: border-color 0.2s, background-color 0.2s;
}

.picker__drink:hover {
  border-color: var(--muted);
}

.picker__drink:has(:checked) {
  border-color: var(--white);
  background: rgb(255 240 222 / 10%);
}

.picker__drink:has(:focus-visible) {
  outline: 2px solid var(--white);
  outline-offset: 2px;
}

.picker__name {
  flex: 1;
  font-weight: 500;
  line-height: 1.35;
}

.picker__check {
  flex: none;
  width: 1.5rem;
  border: 1px solid var(--muted);
  border-radius: 50%;
  fill: none;
  stroke: transparent;
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
}

:checked ~ .picker__check {
  border-color: var(--white);
  background: var(--white);
  stroke: var(--ink);
}

.picker__footer {
  border-top: 1px solid var(--line);
}

.picker__summary {
  min-width: 0;
}

.picker__count {
  font-weight: 600;
}

/* Room for two lines, so the list above does not move while picking. */
.picker__names {
  min-height: 2.8em;
  max-height: 4.2em;
  overflow-y: auto;
  color: var(--muted);
  font-size: 0.875rem;
  line-height: 1.4;
}

.picker__footer .button {
  flex: none;
}

@media (max-width: 899px) {
  .picker__drinks {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 599px) {
  .picker {
    width: 100vw;
    height: 100dvh;
    max-height: none;
    border: 0;
    border-radius: 0;
  }

  .picker__header,
  .picker__footer {
    padding: 0.875rem var(--gutter);
  }

  .picker__footer {
    flex-direction: column;
    align-items: stretch;
  }

  .picker__drinks {
    grid-template-columns: 1fr;
    gap: 0.5rem;
    padding: 0.25rem var(--gutter) 1rem;
  }
}
</style>

<style>
html:has(.picker[open]) {
  overflow: hidden;
}
</style>
