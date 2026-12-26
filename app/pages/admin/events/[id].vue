<script setup lang="ts">
// Older addresses, `/admin/events/new` and `/admin/events/<id>`: the event now opens over the agenda.
definePageMeta({
  redirect: to => ({ path: '/admin/events', query: { ...to.query, event: to.params.id } }),
})
</script>

<template>
  <div />
</template>
