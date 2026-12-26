<script setup lang="ts">
import type { AdminBeverage, AdminPlan } from '#shared/types/admin'
import { symRoundedAdd, symRoundedClose } from '@quasar/extras/material-symbols-rounded'
import { MAX_PLAN_BEVERAGES, planSchema } from '#shared/schemas/content'
import { fillDrinkCount } from '#shared/utils/texts'
import { pickByIds } from '~/admin/pickByIds'
import { useItemForm } from '~/admin/useItemForm'

const props = defineProps<{ plan: AdminPlan, beverages: AdminBeverage[], drinkCount: number }>()
const emit = defineEmits<{ close: [] }>()

const { id, isCustom, items, priceCents, beverageIds, ...fields } = props.plan
const draft = ref(fields)
const price = ref(priceCents)
const isOnRequest = ref(priceCents === null)
const pickedIds = ref([...beverageIds])
/** Rows with an id of their own, so each text keeps its field while the list is put in order. */
const itemRows = ref(items.map(createItemRow))

function createItemRow(text: string) {
  return { id: crypto.randomUUID() as string, text }
}

const { errors, isSaving, save } = useItemForm({
  schema: planSchema,
  // An empty price is `undefined`, because `null` means that it is only given on request.
  getValue: () => ({
    ...draft.value,
    priceCents: isOnRequest.value ? null : price.value ?? undefined,
    items: itemRows.value.map(row => row.text),
    beverageIds: pickedIds.value,
  }),
  endpoint: '/api/admin/plans',
  id,
  anchor: '#quote',
  onDone: () => emit('close'),
})

const picked = computed(() => pickByIds(props.beverages, pickedIds.value))
const available = computed(() => props.beverages.filter(beverage => !pickedIds.value.includes(beverage.id)))
const isFull = computed(() => pickedIds.value.length >= MAX_PLAN_BEVERAGES)
const beverageOptions = computed(() => props.beverages.map(({ id, name }) => ({ value: id, label: name })))

const itemList = useTemplateRef<HTMLElement>('itemList')
async function addItem() {
  itemRows.value.push(createItemRow(''))
  await nextTick()
  ;[...itemList.value?.querySelectorAll('input') ?? []].at(-1)?.focus()
}

function reorderItems(ids: string[]) {
  itemRows.value = pickByIds(itemRows.value, ids)
}

function submit() {
  itemRows.value = itemRows.value.filter(row => row.text.trim())
  save('Pacote salvo.')
}
</script>

<template>
  <AdminPanelForm :is-saving="isSaving" @save="submit" @close="emit('close')">
    <section class="admin-section">
      <AdminField v-slot="{ control }" label="Nome" :error="errors.name" is-required>
        <QInput v-model="draft.name" v-bind="control" autocomplete="off" />
      </AdminField>
      <div class="plan-form__numbers">
        <AdminField v-slot="{ control }" label="Preço" :error="errors.priceCents">
          <AdminMoneyInput v-if="!isOnRequest" v-model="price" v-bind="control" />
          <QInput v-else model-value="Sob consulta" v-bind="control" readonly />
        </AdminField>
        <AdminField v-slot="{ control }" label="Convidados até" :error="errors.maxGuests">
          <AdminIntegerInput v-model="draft.maxGuests" v-bind="control" :max-digits="6" />
        </AdminField>
        <AdminField v-slot="{ control }" label="Horas até" :error="errors.maxHours">
          <AdminIntegerInput v-model="draft.maxHours" v-bind="control" :max-digits="3" />
        </AdminField>
      </div>
      <QToggle v-model="isOnRequest" label="Mostrar “Sob consulta” no lugar do preço" dense />
      <AdminField v-if="isCustom" v-slot="{ control }" label="Texto do pacote" :error="errors.description" :hint="`No site: ${fillDrinkCount(draft.description ?? '', drinkCount)}`">
        <QInput v-model="draft.description" v-bind="control" type="textarea" autogrow />
      </AdminField>
      <p v-if="isCustom" class="admin-hint" v-text="'Escreva {{quantidade}} onde deve aparecer o número de drinks da carta. Os drinks que o cliente escolhe são os da carta do site.'" />
    </section>

    <section v-if="!isCustom" class="admin-section" aria-labelledby="plan-beverages">
      <h3 id="plan-beverages" class="admin-section__heading">Bebidas <span class="admin-muted plan-form__count">{{ pickedIds.length }} de {{ MAX_PLAN_BEVERAGES }}</span></h3>
      <div class="plan-form__stage" :class="{ 'plan-form__stage--empty': !picked.length }">
        <BottleGroup v-if="picked.length" :bottles="picked.map(beverage => beverage.bottle)" />
        <p v-else>Sem garrafas, o site mostra o desenho de uma taça.</p>
      </div>
      <AdminSortableList v-if="picked.length" v-slot="{ item: beverage }" :items="picked" :get-name="beverage => beverage.name" @reorder="pickedIds = $event">
        <div class="plan-form__beverage">
          <AdminImageThumb :image="beverage.bottle.image" fit="contain" class="plan-form__thumb" />
          <span>{{ beverage.name }}</span>
          <QBtn :icon="symRoundedClose" flat round size="sm" class="plan-form__remove" :aria-label="`Tirar ${beverage.name} do pacote`" @click="pickedIds = pickedIds.filter(pickedId => pickedId !== beverage.id)" />
        </div>
      </AdminSortableList>

      <div v-if="available.length">
        <p class="plan-form__label">{{ isFull ? 'O pacote está cheio. Tire uma bebida para colocar outra.' : 'Toque para colocar no pacote' }}</p>
        <ul class="plan-form__available">
          <li v-for="beverage in available" :key="beverage.id">
            <button type="button" :disabled="isFull" :aria-label="`Colocar ${beverage.name} no pacote`" @click="pickedIds.push(beverage.id)">
              <AdminImageThumb :image="beverage.bottle.image" fit="contain" class="plan-form__tile" />
              <span>{{ beverage.name }}</span>
            </button>
          </li>
        </ul>
      </div>
      <p v-if="errors.beverageIds" class="text-negative plan-form__label">{{ errors.beverageIds }}</p>
      <p class="admin-hint">Falta alguma garrafa? Cadastre em <NuxtLink to="/admin/beverages">Bebidas</NuxtLink>.</p>
    </section>

    <section v-if="!isCustom" class="admin-section" aria-labelledby="plan-items">
      <h3 id="plan-items" class="admin-section__heading">Também inclui</h3>
      <div v-if="itemRows.length" ref="itemList">
        <AdminSortableList v-slot="{ item: row }" :items="itemRows" :get-name="row => row.text || 'item vazio'" @reorder="reorderItems">
          <div class="plan-form__item">
            <AdminField v-slot="{ control }" label="Item" is-label-hidden :error="errors[`items.${itemRows.indexOf(row)}`]">
              <QInput v-model="row.text" v-bind="control" placeholder="Ex.: 2 bartenders" autocomplete="off" />
            </AdminField>
            <QBtn :icon="symRoundedClose" flat round size="sm" class="plan-form__remove" :aria-label="`Remover ${row.text || 'item vazio'}`" @click="itemRows = itemRows.filter(other => other.id !== row.id)" />
          </div>
        </AdminSortableList>
      </div>
      <p v-if="errors.items" class="text-negative plan-form__label">{{ errors.items }}</p>
      <QBtn label="Adicionar item" :icon="symRoundedAdd" flat color="primary" class="plan-form__add" @click="addItem" />
    </section>

    <section class="admin-section" aria-labelledby="plan-courtesy">
      <h3 id="plan-courtesy" class="admin-section__heading">Cortesia</h3>
      <AdminField v-slot="{ control }" label="Texto" :error="errors.courtesy" hint="No site aparece depois de “Cortesia:”. Deixe vazio se não tiver.">
        <QInput v-model="draft.courtesy" v-bind="control" autocomplete="off" />
      </AdminField>
      <AdminField v-slot="{ control }" label="Garrafa" :error="errors.courtesyBeverageId" class="plan-form__courtesy">
        <QSelect v-model="draft.courtesyBeverageId" v-bind="control" :options="beverageOptions" emit-value map-options options-dense clearable :clear-icon="symRoundedClose" />
      </AdminField>
    </section>

    <section class="admin-section" aria-labelledby="plan-display">
      <h3 id="plan-display" class="admin-section__heading">No site</h3>
      <div>
        <QToggle v-model="draft.isFeatured" label="Destacar este pacote" dense />
        <p class="admin-hint plan-form__toggle-hint">Só um pacote fica em destaque por vez.</p>
      </div>
      <div>
        <QToggle :model-value="!draft.isHidden" label="Mostrar este pacote" dense @update:model-value="draft.isHidden = !$event" />
        <p v-if="draft.isHidden" class="admin-hint plan-form__toggle-hint">Ele fica guardado aqui e não aparece para os clientes.</p>
      </div>
    </section>
  </AdminPanelForm>
</template>

<style scoped>
.plan-form__numbers {
  display: grid;
  grid-template-columns: 9.25rem 7.5rem 6.5rem;
  gap: 0.75rem;
}

.plan-form__count {
  margin-left: 0.375rem;
  font-size: 0.8125rem;
  font-weight: 500;
}

/* Same colors and composition of the plan cards. */
.plan-form__stage {
  --white: #f4ece3;
  --ink: #0d0c0b;
  --bottle-height: 10rem;
  --shelf: 0.32;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  height: 15.5rem;
  padding-bottom: 1rem;
  border-radius: 8px;
  background: #1d1a17;
}

.plan-form__stage :deep(ul) {
  margin: 0;
  padding: 0;
  list-style: none;
}

.plan-form__stage--empty {
  align-items: center;
  height: 6rem;
  padding: 1rem;
  color: #bdb4a9;
  text-align: center;
}

.plan-form__stage--empty p {
  margin: 0;
}

.plan-form__beverage,
.plan-form__item {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  gap: 0.625rem;
  align-items: center;
  padding-block: 0.3125rem;
}

.plan-form__item {
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 0.25rem;
}

.plan-form__thumb {
  width: 2.25rem;
  height: 2.75rem;
  padding: 0.1875rem;
}

.plan-form__remove {
  order: 1;
  color: var(--admin-muted);
}

.plan-form__label {
  margin: 0 0 0.5rem;
  font-size: 0.8125rem;
  font-weight: 550;
}

.plan-form__available {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(6.75rem, 1fr));
  gap: 0.5rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.plan-form__available button {
  display: grid;
  gap: 0.25rem;
  width: 100%;
  height: 100%;
  padding: 0.375rem;
  border: 1px solid var(--admin-line);
  border-radius: 8px;
  background: none;
  color: inherit;
  font: inherit;
  font-size: 0.75rem;
  font-weight: 550;
  line-height: 1.3;
  cursor: pointer;
}

.plan-form__available button:hover:not(:disabled) {
  border-color: var(--q-primary);
}

.plan-form__available button:focus-visible {
  outline: 2px solid var(--q-primary);
  outline-offset: 1px;
}

.plan-form__available button:disabled {
  opacity: 0.5;
  cursor: default;
}

.plan-form__tile {
  width: 100%;
  height: 4.5rem;
}

.plan-form__add {
  justify-self: start;
  margin: -0.375rem 0 -0.375rem -0.75rem;
  padding-inline: 0.75rem;
}

.plan-form__courtesy {
  max-width: 18rem;
}

.plan-form__toggle-hint {
  padding-left: 2.75rem;
}

.admin-hint a {
  color: var(--admin-text);
  font-weight: 600;
}

@media (max-width: 699px) {
  .plan-form__numbers {
    grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr) minmax(0, 0.8fr);
    gap: 0.5rem;
  }

  .plan-form__stage {
    --bottle-height: min(58vw, 10rem);
  }
}
</style>
