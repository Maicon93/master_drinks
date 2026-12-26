<script setup lang="ts">
import { siteName, siteUrl } from '#shared/utils/site'

const cacheControl = useResponseHeader('cache-control')
const { data, error } = await useFetch('/api/landing', {
  onResponse({ response }) {
    // The default content, shown when the database fails, must not be kept in any cache.
    if (import.meta.server && response.headers.get('cache-control') === 'no-store') cacheControl.value = 'no-store'
  },
})
if (!data.value) throw createError({ statusCode: 500, statusMessage: 'Landing content unavailable', cause: error.value, fatal: true })

const content = data.value
provideLanding(content)

const { title, description } = content.seo

useSeoMeta({
  title,
  description,
  ogTitle: title,
  ogDescription: description,
  ogType: 'website',
  ogLocale: 'pt_BR',
  ogSiteName: siteName,
  ogUrl: siteUrl ?? undefined,
  ogImage: `${siteUrl ?? ''}/images/social-share.jpg`,
  ogImageWidth: 1200,
  ogImageHeight: 630,
  ogImageAlt: "Três drinks sobre um balcão escuro, ao lado do logo da Master Drink's",
  twitterCard: 'summary_large_image',
})

useHead({
  link: siteUrl ? [{ rel: 'canonical', href: `${siteUrl}/` }] : [],
})
</script>

<template>
  <div>
    <a class="skip-link" href="#main">Pular para o conteúdo</a>
    <SiteHeader />
    <main id="main" tabindex="-1">
      <HeroSection />
      <DrinksSection v-if="content.drinks.items.length" />
      <EventsSection v-if="content.gallery.photos.length" />
      <EventTypesSection v-if="content.eventTypes.items.length" />
      <QuoteSection v-if="content.quote.plans.length" />
    </main>
    <SiteFooter />
  </div>
</template>
