<script setup lang="ts">
/** Looks like a single field: hours and minutes share the same box. */
defineProps<{ 'for'?: string, 'error'?: boolean, 'aria-describedby'?: string }>()
defineOptions({ inheritAttrs: false })
const duration = defineModel<number | null>({ required: true })

const hours = computed(() => duration.value === null ? '' : String(Math.floor(duration.value / 60)))
const minutes = computed(() => duration.value === null ? '' : String(duration.value % 60))

const minutesId = useId()

/** The boxes fit what is typed, so both numbers read as one text. */
function getWidth(text: string, minimum: number) {
  return { width: `calc(0.75rem + ${Math.max(text.length, minimum)}ch)` }
}

function update(part: 'hours' | 'minutes', event: Event) {
  const input = event.target as HTMLInputElement
  const typed = Number(input.value.replace(/\D/g, ''))
  const total = part === 'hours' ? typed * 60 + Number(minutes.value) : Number(hours.value) * 60 + Math.min(typed, 59)
  duration.value = total || null
  // Vue leaves the text alone when the value does not change, such as after typing a letter.
  input.value = part === 'hours' ? hours.value : minutes.value
}
</script>

<template>
  <div class="duration" :class="{ 'duration--error': error }" role="group" aria-label="Duração">
    <input :id="$props.for" :value="hours" :style="getWidth(hours, 1)" aria-label="Horas" inputmode="numeric" maxlength="3" placeholder="0" autocomplete="off" :aria-describedby="$props['aria-describedby']" @input="update('hours', $event)">
    <label :for="$props.for" aria-hidden="true">h</label>
    <input :id="minutesId" :value="minutes" :style="getWidth(minutes, 2)" aria-label="Minutos" inputmode="numeric" maxlength="2" placeholder="00" autocomplete="off" @input="update('minutes', $event)">
    <label :for="minutesId" class="duration__rest" aria-hidden="true">min</label>
  </div>
</template>

<style scoped>
.duration {
  display: flex;
  align-items: center;
  height: var(--admin-control-height);
  border: 1px solid var(--admin-control-line);
  border-radius: var(--admin-control-radius);
  background: var(--admin-surface);
  transition: border-color 0.15s, box-shadow 0.15s;
}

.duration:hover {
  border-color: var(--admin-control-line-hover);
}

.duration:focus-within {
  border-color: var(--q-primary);
  box-shadow: var(--admin-focus-ring);
}

.duration--error {
  border-color: var(--q-negative);
}

.duration input {
  box-sizing: border-box;
  height: 100%;
  padding: 0 0 0 0.75rem;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  font-size: var(--admin-control-font);
  outline: none;
}

.duration input::placeholder {
  color: var(--admin-placeholder);
}

.duration label {
  padding-left: 0.25rem;
  color: var(--admin-muted);
  font-size: 0.8125rem;
  line-height: 2.25rem;
  cursor: text;
}

.duration .duration__rest {
  flex: 1;
}
</style>
