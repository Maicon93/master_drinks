<script setup lang="ts">
import type { GlassType } from '#shared/types/content'

interface GlassDrawing {
  /** Filled area of the drink. */
  liquid: string
  outline: string
}

const drawings: Record<GlassType, GlassDrawing> = {
  martini: {
    liquid: 'M24 30H76L50 60Z',
    outline: 'M14 18H86L50 60ZM50 60V110M30 112C36 109 64 109 70 112ZM24 30H76M42 48L74 8',
  },
  coupe: {
    liquid: 'M17 38H83C79 54 64 62 50 62S21 54 17 38Z',
    outline: 'M15 28H85C85 50 67 62 50 62S15 50 15 28ZM50 62V110M30 112C36 109 64 109 70 112ZM17 38H83',
  },
  wine: {
    liquid: 'M26 34H74C74 54 64 66 50 66S26 54 26 34Z',
    outline: 'M30 8H70C76 34 76 66 50 66S24 34 30 8ZM50 66V110M32 112C38 109 62 109 68 112ZM26 34H74M36 34L46 44L56 34',
  },
  balloon: {
    liquid: 'M20 34H80C82 56 68 68 50 68S18 56 20 34Z',
    outline: 'M29 10H71C90 38 80 68 50 68S10 38 29 10ZM50 68V110M32 112C38 109 62 109 68 112ZM20 34H80M34 34L42 48L54 40L50 34M58 34A10 10 0 0 0 78 34',
  },
  highball: {
    liquid: 'M31 28H69L66 108H34Z',
    outline: 'M30 12H70L66 112H34ZM31 28H69M38 38H54V54H38ZM46 62H62V78H46ZM52 28L62 2',
  },
  hurricane: {
    liquid: 'M33 26H67C67 40 60 44 62 58C65 76 60 92 50 92S35 76 38 58C40 44 33 40 33 26Z',
    outline: 'M31 10H69C70 38 60 42 62 58C65 76 60 92 50 92S35 76 38 58C40 42 30 38 31 10ZM50 92V110M34 112C40 109 60 109 66 112ZM33 26H67M54 26L64 0',
  },
  lowball: {
    liquid: 'M24 64H76L73 108H27Z',
    outline: 'M22 46H78L73 112H27ZM24 64H76M36 58L56 54L60 74L40 78ZM54 80L68 84L64 98L50 94Z',
  },
  mug: {
    liquid: 'M24 52H68V108H24Z',
    outline: 'M22 40H70M24 40V112H68V40M68 52C94 46 94 98 68 94M24 52H68',
  },
}

defineProps<{ type: GlassType }>()
</script>

<template>
  <svg class="glass" viewBox="0 0 100 116" aria-hidden="true" focusable="false">
    <path class="glass__liquid" :d="drawings[type].liquid" />
    <path class="glass__outline" :d="drawings[type].outline" />
  </svg>
</template>

<style scoped>
.glass {
  overflow: visible;
}

.glass__liquid {
  fill: currentColor;
  opacity: 0.1;
  transition: opacity 0.3s;
}

.glass__outline {
  fill: none;
  stroke: currentColor;
  stroke-width: 1.4;
  stroke-linejoin: round;
  stroke-linecap: round;
}
</style>
