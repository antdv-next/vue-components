<script setup lang="ts">
import Item from './slot-target.item.vue'

defineProps<{ rows: boolean[] }>()
</script>

<template>
  <div v-for="(on, i) in rows" :key="i">
    <Item :on="on">
      <button class="own">
        text
      </button>
    </Item>
  </div>
</template>
