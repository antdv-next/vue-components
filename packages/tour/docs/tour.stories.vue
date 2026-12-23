<script setup lang="ts">
import Animated from './animated.vue'
import Basic from './basic.vue'
import Container from './container.vue'
import Panel from './panel.vue'
import Placement from './placement.vue'
import Switches from './switches.vue'
</script>

<template>
  <Story title="Tour">
    <Variant title="basic">
      <Basic />
    </Variant>
    <Variant title="Animated">
      <Animated />
    </Variant>
    <Variant title="Steps, mask and motion">
      <Switches />
    </Variant>
    <Variant title="Placements, gap and arrow">
      <Placement />
    </Variant>
    <Variant title="Own panel, controlled">
      <Panel />
    </Variant>
    <Variant title="In its container">
      <Container />
    </Variant>
  </Story>
</template>
