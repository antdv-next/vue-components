<script setup lang="ts">
import Controlled from './controlled.vue'
import Debug from './debug.vue'
import Editable from './editable.vue'
import Handle from './handle.vue'
import HandleRender from './handleRender.vue'
import MarkSlot from './mark-slot.vue'
import Marks from './marks.vue'
import Multiple from './multiple.vue'
import RangeEditable from './range-editable.vue'
import Range from './range.vue'
import SliderDemo from './sliderDemo.vue'
import VerticalReverse from './vertical-reverse.vue'
import Vertical from './vertical.vue'

import '../docs/assets/index.less'
</script>

<template>
  <Story title="Slider">
    <Variant title="debug">
      <Debug />
    </Variant>
    <Variant title="Editable">
      <Editable />
    </Variant>
    <Variant title="Handle">
      <Handle />
    </Variant>
    <Variant title="Marks">
      <Marks />
    </Variant>
    <Variant title="Multiple">
      <Multiple />
    </Variant>
    <Variant title="Range">
      <Range />
    </Variant>
    <Variant title="Slider">
      <SliderDemo />
    </Variant>
    <Variant title="Vertical">
      <Vertical />
    </Variant>
    <Variant title="Basic">
      <Controlled />
    </Variant>
    <Variant title="Editable range and draggable track">
      <RangeEditable />
    </Variant>
    <Variant title="Mark slot and dots">
      <MarkSlot />
    </Variant>
    <Variant title="Vertical, reversed and range">
      <VerticalReverse />
    </Variant>
    <Variant title="Handle render">
      <HandleRender />
    </Variant>
  </Story>
</template>

<style scoped>

</style>
