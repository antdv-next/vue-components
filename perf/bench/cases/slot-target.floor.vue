<script setup lang="ts">
import Item from './slot-target.floor.item.vue'

defineProps<{ rows: boolean[] }>()
</script>

<template>
  <div v-for="(on, i) in rows" :key="i">
    <Item v-slot="{ bind }" :on="on">
      <button class="own" v-bind="bind">
        text
      </button>
    </Item>
  </div>
</template>
