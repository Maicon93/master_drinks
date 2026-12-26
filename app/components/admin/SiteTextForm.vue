<script setup lang="ts">
import type { SiteSection } from '#shared/schemas/content'
import type { AdminSite } from '#shared/types/admin'
import type { SiteImage } from '#shared/types/content'
import { siteSectionSchemas } from '#shared/schemas/content'
import { formatPhone } from '#shared/utils/phone'
import { DRINK_COUNT_TOKEN, fillDrinkCount } from '#shared/utils/texts'
import { siteSections } from '~/admin/siteSections'
import { useItemForm } from '~/admin/useItemForm'

const props = defineProps<{ section: SiteSection, site: AdminSite }>()
const emit = defineEmits<{ close: [] }>()

/** All the texts, but only the ones of this section are shown and saved. */
const { hero, contact, ...others } = props.site.texts
const draft = ref({
  ...structuredClone(toRaw(others)),
  hero: { ...hero },
  contact: { whatsappNumber: formatPhone(contact.whatsappNumber), instagramHandle: contact.instagramHandle },
})
const heroImage = ref(props.site.heroImage)
const isUploading = ref(false)

const { errors, isSaving, save } = useItemForm({
  schema: siteSectionSchemas[props.section],
  getValue: () => draft.value[props.section],
  endpoint: '/api/admin/site',
  id: props.section,
  panel: 'section',
  anchor: siteSections[props.section].anchor,
  onDone: () => emit('close'),
})

function fill(text: string) {
  return fillDrinkCount(text, props.site.drinkCount)
}

/** Shows the result only when the text has something to replace. */
function getPreview(text: string) {
  return fill(text) === text ? undefined : `No site: ${fill(text)}`
}

function setHeroImage(image: SiteImage) {
  Object.assign(draft.value.hero, { imageId: image.id, imageAlt: '', focusX: 70, focusY: 50 })
}

function formatTypedPhone(typed: string | number | null) {
  draft.value.contact.whatsappNumber = formatPhone(String(typed ?? '').replace(/\D/g, '').slice(0, 13))
}
</script>

<template>
  <AdminPanelForm :is-saving="isSaving || isUploading" @save="save('Site atualizado.')" @close="emit('close')">
    <template v-if="section === 'hero'">
      <section class="admin-section">
        <AdminField v-slot="{ control }" label="Título" :error="errors.title" hint="Curto fica melhor: até umas cinco palavras." is-required>
          <QInput v-model="draft.hero.title" v-bind="control" autocomplete="off" />
        </AdminField>
        <AdminField v-slot="{ control }" label="Texto" :error="errors.text" :hint="getPreview(draft.hero.text)" is-required>
          <QInput v-model="draft.hero.text" v-bind="control" type="textarea" autogrow />
        </AdminField>
        <AdminField v-slot="{ control }" label="Texto do botão" :error="errors.buttonLabel" hint="O botão leva até os pacotes." is-required class="site-form__short">
          <QInput v-model="draft.hero.buttonLabel" v-bind="control" autocomplete="off" />
        </AdminField>
      </section>
      <section class="admin-section">
        <AdminImageInput v-model:image="heroImage" v-model:is-uploading="isUploading" kind="hero" label="Imagem" :error="errors.imageId" hint="Use uma foto deitada e grande, com o assunto do lado direito: o texto fica por cima do lado esquerdo." is-required @uploaded="setHeroImage">
          <AdminFocusPicker v-if="heroImage && !heroImage.path" v-model:focus-x="draft.hero.focusX" v-model:focus-y="draft.hero.focusY" :image="heroImage" :ratio="16 / 10" />
          <AdminImageThumb v-else :image="heroImage" class="site-form__image" />
        </AdminImageInput>
        <AdminField v-slot="{ control }" label="Descrição da imagem" :error="errors.imageAlt" hint="Lida em voz alta para quem não enxerga e usada pelo Google." is-required>
          <QInput v-model="draft.hero.imageAlt" v-bind="control" type="textarea" autogrow />
        </AdminField>
      </section>
    </template>

    <section v-else-if="section === 'contact'" class="admin-section">
      <AdminField v-slot="{ control }" label="WhatsApp" :error="errors.whatsappNumber" hint="Todos os botões do site abrem a conversa com este número." is-required class="site-form__short">
        <QInput :model-value="draft.contact.whatsappNumber" v-bind="control" inputmode="tel" placeholder="(49) 98888-7777" autocomplete="off" @update:model-value="formatTypedPhone" />
      </AdminField>
      <AdminField v-slot="{ control }" label="Instagram" :error="errors.instagramHandle" hint="O nome do perfil, como aparece no aplicativo." is-required class="site-form__short">
        <QInput v-model="draft.contact.instagramHandle" v-bind="control" prefix="@" autocomplete="off" autocapitalize="none" spellcheck="false" />
      </AdminField>
    </section>

    <template v-else-if="section === 'seo'">
      <section class="admin-section">
        <AdminField v-slot="{ control }" label="Título" :error="errors.title" hint="Aparece na aba do navegador, no Google e quando alguém compartilha o link." is-required>
          <QInput v-model="draft.seo.title" v-bind="control" autocomplete="off" />
        </AdminField>
        <AdminField v-slot="{ control }" label="Descrição" :error="errors.description" is-required>
          <QInput v-model="draft.seo.description" v-bind="control" type="textarea" autogrow />
        </AdminField>
        <p class="admin-hint">Escreva {{ DRINK_COUNT_TOKEN }} onde deve aparecer o número de drinks da carta. Ele se atualiza sozinho.</p>
      </section>
      <section class="admin-section" aria-labelledby="seo-preview">
        <h3 id="seo-preview" class="admin-section__heading">Como fica no Google</h3>
        <div class="site-form__google">
          <strong>{{ draft.seo.title }}</strong>
          <p>{{ fill(draft.seo.description) }}</p>
        </div>
      </section>
    </template>

    <section v-else class="admin-section">
      <AdminField v-slot="{ control }" label="Título" :error="errors.title" is-required>
        <QInput v-model="draft[section].title" v-bind="control" autocomplete="off" />
      </AdminField>
      <template v-if="section === 'drinks'">
        <AdminField v-slot="{ control }" label="Texto" :error="errors.text" :hint="getPreview(draft.drinks.text)" is-required>
          <QInput v-model="draft.drinks.text" v-bind="control" type="textarea" autogrow />
        </AdminField>
        <p class="admin-hint">Escreva {{ DRINK_COUNT_TOKEN }} onde deve aparecer o número de drinks da carta. Ele se atualiza sozinho.</p>
      </template>
    </section>
  </AdminPanelForm>
</template>

<style scoped>
.site-form__short {
  max-width: 18rem;
}

.site-form__image {
  width: 100%;
  aspect-ratio: 16 / 9;
}

.site-form__google {
  padding: 1rem;
  border: 1px solid var(--admin-line);
  border-radius: 8px;
  font-family: Arial, sans-serif;
  overflow-wrap: anywhere;
}

.site-form__google strong {
  color: #1a0dab;
  font-size: 1.25rem;
  font-weight: 400;
  line-height: 1.3;
}

.site-form__google p {
  margin: 0.25rem 0 0;
  color: #4d5156;
  font-size: 0.875rem;
  line-height: 1.55;
}
</style>
