<script setup lang="ts">
import type { RenderedContract } from '#shared/utils/contract'
import { fillPages } from '#shared/utils/contract'

/** The contract on screen, close to how the PDF comes out. */
const props = defineProps<{ contract: RenderedContract }>()

type Block = RenderedContract['blocks'][number]
type Row = Extract<Block, { type: 'row' }>
type Group = Exclude<Block, Row> | { type: 'table', rows: Row[] }

const groups = computed(() => props.contract.blocks.reduce<Group[]>((list, block) => {
  const last = list.at(-1)
  if (block.type !== 'row') list.push(block)
  else if (last?.type === 'table') last.rows.push(block)
  else list.push({ type: 'table', rows: [block] })
  return list
}, []))

const tags = { title: 'h3', subtitle: 'p', heading: 'h4', item: 'p', party: 'p', right: 'p', paragraph: 'p' } as const
</script>

<template>
  <article class="contract-preview">
    <template v-for="(group, index) in groups" :key="index">
      <table v-if="group.type === 'table'">
        <tbody>
          <tr v-for="(row, rowIndex) in group.rows" :key="rowIndex" :class="{ 'contract-preview__header': row.isHeader }">
            <component :is="row.isHeader || cellIndex === 0 ? 'th' : 'td'" v-for="(runs, cellIndex) in row.cells" :key="cellIndex" :scope="row.isHeader ? 'col' : cellIndex === 0 ? 'row' : undefined">
              <AdminContractRuns :runs="runs" />
            </component>
          </tr>
        </tbody>
      </table>
      <div v-else-if="group.type === 'signatures'" class="contract-preview__signatures">
        <p v-for="(signature, signatureIndex) in group.signatures" :key="signatureIndex">
          <strong>{{ signature.name }}</strong><br>
          <template v-for="line in signature.lines" :key="line">{{ line }}<br></template>
          <em>{{ signature.label }}</em>
        </p>
      </div>
      <component :is="tags[group.type]" v-else :class="`contract-preview__${group.type}`"><AdminContractRuns :runs="group.runs" /></component>
    </template>
    <p v-if="contract.footer" class="contract-preview__footer"><span>{{ fillPages(contract.footer.left, 1, 2) }}</span><span>{{ fillPages(contract.footer.right, 1, 2) }}</span></p>
  </article>
</template>

<style scoped>
.contract-preview {
  padding: 1.5rem;
  border: 1px solid var(--admin-line);
  border-radius: 8px;
  color: #1d293b;
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 0.8125rem;
  line-height: 1.55;
  overflow-wrap: anywhere;
}

.contract-preview p {
  margin: 0 0 0.75rem;
}

.contract-preview h3,
.contract-preview h4 {
  margin: 0;
  color: #1d3a5e;
  font-weight: 700;
  line-height: 1.35;
}

.contract-preview h3 {
  font-size: 1.125rem;
  text-align: center;
}

.contract-preview h4 {
  margin: 1.125rem 0 0.5rem;
  padding-bottom: 0.25rem;
  border-bottom: 1px solid #cbd5e1;
  font-size: 0.9375rem;
}

.contract-preview .contract-preview__subtitle {
  margin: 0.25rem 0 1rem;
  padding-bottom: 0.625rem;
  border-bottom: 2px solid #1d3a5e;
  color: #465469;
  font-size: 0.75rem;
  text-align: center;
}

.contract-preview .contract-preview__party {
  padding-left: 0.75rem;
  border-left: 3px solid #1d3a5e;
}

.contract-preview .contract-preview__item {
  position: relative;
  margin-bottom: 0.25rem;
  padding-left: 1.125rem;
}

.contract-preview .contract-preview__item + :not(.contract-preview__item) {
  margin-top: 0.75rem;
}

.contract-preview__item::before {
  content: '•';
  position: absolute;
  left: 0.375rem;
}

.contract-preview__right {
  text-align: right;
}

.contract-preview table {
  width: 100%;
  margin-bottom: 0.75rem;
  border-collapse: collapse;
  table-layout: fixed;
}

.contract-preview th,
.contract-preview td {
  padding: 0.375rem 0.5rem;
  border: 1px solid #cbd5e1;
  text-align: left;
  vertical-align: top;
}

.contract-preview__header th {
  background: #f1f4f9;
  color: #1d3a5e;
}

.contract-preview__signatures {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1rem;
  margin-top: 2.5rem;
  font-size: 0.75rem;
  text-align: center;
}

.contract-preview__signatures p {
  padding-top: 0.375rem;
  border-top: 1px solid;
}

.contract-preview .contract-preview__footer {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  margin: 1rem 0 0;
  padding-top: 0.5rem;
  border-top: 1px solid #cbd5e1;
  color: #64748b;
  font-size: 0.6875rem;
}

.contract-preview__footer span:last-child {
  flex: none;
}
</style>
