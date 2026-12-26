<script setup lang="ts">
import type { EventDetails } from '#shared/types/admin'
import { isValidDate } from '#shared/utils/dates'
import { NEW_EVENT, useEventPanel } from '~/admin/useEventPanel'

type EditableEvent = Omit<EventDetails, 'id'> & { id?: string }

const { eventId, date, closePanel } = useEventPanel()

const isOpen = ref(false)
/** What the panel shows. It outlives `isOpen`, so the content stays in place while it slides away. */
const shownId = ref<string | null>(null)
const event = ref<EditableEvent | null>(null)
const error = ref<unknown>()

const title = computed(() => shownId.value === NEW_EVENT ? 'Novo evento' : 'Editar evento')

function createEvent(): EditableEvent {
  return {
    title: '',
    date: date.value && isValidDate(date.value) ? date.value : '',
    time: null,
    venue: null,
    grossAmountCents: null,
    guestCount: null,
    durationMinutes: null,
    clientId: null,
    drinks: [],
    bartenderCount: null,
    waiterCount: null,
    hasDraftBeer: false,
    paymentTerms: null,
    city: null,
    state: null,
    address: null,
    costs: [],
    contract: null,
  }
}

async function load(id: string) {
  error.value = undefined
  event.value = null
  if (id === NEW_EVENT) {
    event.value = createEvent()
    return
  }
  try {
    const details = await $fetch<EventDetails>(`/api/admin/events/${encodeURIComponent(id)}`)
    if (shownId.value === id) event.value = details
  }
  catch (reason) {
    if (shownId.value === id) error.value = reason
  }
}

watch(eventId, (id) => {
  isOpen.value = id !== null
  if (id === null) return
  shownId.value = id
  load(id)
}, { immediate: true })

function clear() {
  shownId.value = null
  event.value = null
}
</script>

<template>
  <AdminSidePanel :is-open="isOpen" :title="title" @close="closePanel" @hide="clear">
    <AdminEventForm v-if="event" :key="shownId ?? ''" :event="event" @close="closePanel" />
    <AdminLoadState v-else :status="error ? 'error' : 'pending'" :error="error" :has-data="false" @retry="shownId && load(shownId)" />
  </AdminSidePanel>
</template>
