<script setup lang="ts">
const { content: { drinks } } = useLanding()
</script>

<template>
  <section id="drinks" class="section" aria-labelledby="drinks-title">
    <div class="drinks__intro container">
      <h2 id="drinks-title">{{ drinks.title }}</h2>
      <p class="lead">{{ drinks.text }}</p>
    </div>
    <DrinkCarousel :drinks="drinks.items" />
  </section>
</template>

<style scoped>
.drinks__intro {
  display: flex;
  flex-wrap: wrap;
  align-items: end;
  justify-content: space-between;
  gap: 0.75rem 3rem;
  margin-bottom: var(--photos-gap);
}
</style>
