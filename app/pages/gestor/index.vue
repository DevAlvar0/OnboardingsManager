<template>
  <GestorProcesos v-if="view === 'procesos'" />
  <GestorUsuarios v-else-if="view === 'usuarios'" />
  <GestorRevisiones v-else-if="view === 'revisiones'" />
</template>

<script setup lang="ts">
definePageMeta({ layout: 'gestor', middleware: ['auth'] })

const { view } = useGestorView()
</script>
