<template>

</template>

<script setup>

// Se utiliza como página protegida para redirigir según rol
definePageMeta({
  middleware: 'auth'
});

</script>