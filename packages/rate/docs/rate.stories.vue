<script setup lang="ts">
import Characters from './characters.vue'
import Custom from './custom.vue'
import Simple from './simple.vue'
import States from './states.vue'
import Value from './value.vue'
import './index.less'
</script>

<template>
  <Story title="Rate">
    <Variant title="Simple">
      <Simple />
    </Variant>
    <Variant title="value">
      <Value />
    </Variant>
    <Variant title="states">
      <States />
    </Variant>
    <Variant title="characters">
      <Characters />
    </Variant>
    <Variant title="characterRender">
      <Custom />
    </Variant>
  </Story>
</template>
