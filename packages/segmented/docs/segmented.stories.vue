<script setup lang="ts">
import Basic from './basic.vue'
import ControlledFixed from './controlled-fixed.vue'
import Controlled from './controlled.vue'
import ItemRender from './item-render.vue'
import Labels from './labels.vue'
import LastChange from './last-change.vue'
import RtlSwitch from './rtl-switch.vue'
import Rtl from './rtl.vue'
import './assets/style.less'
</script>

<template>
  <Story title="Segmented">
    <Variant title="basic">
      <Basic />
    </Variant>
    <Variant title="rtl">
      <Rtl />
    </Variant>
    <Variant title="controlled">
      <Controlled />
    </Variant>
    <Variant title="last change">
      <LastChange />
    </Variant>
    <Variant title="controlled fixed">
      <ControlledFixed />
    </Variant>
    <Variant title="rtl switch">
      <RtlSwitch />
    </Variant>
    <Variant title="labels">
      <Labels />
    </Variant>
    <Variant title="itemRender">
      <ItemRender />
    </Variant>
  </Story>
</template>
