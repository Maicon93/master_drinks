<script setup lang="ts">
const { content: { gallery, contact } } = useLanding()
</script>

<template>
  <section id="events" class="section container" aria-labelledby="events-title">
    <h2 id="events-title">{{ gallery.title }}</h2>
    <PhotoMosaic class="events__mosaic" :photos="gallery.photos" />
    <a class="events__more" :href="contact.instagramUrl" target="_blank" rel="noopener">
      Ver mais no Instagram<span class="visually-hidden"> (abre em nova aba)</span>
    </a>
  </section>
</template>

<style scoped>
.events__mosaic {
  margin-top: var(--photos-gap);
}

.events__more {
  display: inline-block;
  margin-block: 2rem -0.625rem;
  padding-block: 0.625rem;
  font-weight: 600;
  text-underline-offset: 0.4em;
}
</style>
