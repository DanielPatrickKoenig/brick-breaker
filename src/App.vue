<script setup>
import BlocksGame from './components/BlocksGame.vue';
import ResourceManager from './utils/ResourceManager';
import { onMounted, ref } from 'vue';

const ready = ref(false);

const initialize = async () => {
  await ResourceManager.getInstance().loadImages((progress) => {
      console.log(`Loading progress: ${progress}%`);
  });

  ready.value = true;
}

onMounted(() => {
  initialize();
});
</script>

<template>
  <BlocksGame v-if="ready"/>
</template>
