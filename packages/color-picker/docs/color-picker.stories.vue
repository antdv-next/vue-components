<script setup lang="ts">
import Basic from './basic.vue'
import Block from './block.vue'
import BlockClick from './blockClick.vue'
import Controlled from './controlled.vue'
import CustomRender from './customRender.vue'
import CustomSlider from './customSlider.vue'
import Disabled from './disabled.vue'
import DisabledAlpha from './disabledAlpha.vue'
import PanelRender from './panelRender.vue'
import ValueFormat from './valueFormat.vue'
import './assets/index.less'
</script>

<template>
  <Story title="ColorPicker">
    <Variant title="Basic">
      <Basic />
    </Variant>
    <Variant title="Disabled">
      <Disabled />
    </Variant>
    <Variant title="Disabled Alpha">
      <DisabledAlpha />
    </Variant>
    <Variant title="CustomRender">
      <CustomRender />
    </Variant>
    <Variant title="Block">
      <Block />
    </Variant>
    <Variant title="ValueFormat">
      <ValueFormat />
    </Variant>
    <Variant title="Controlled">
      <Controlled />
    </Variant>
    <Variant title="Panel render">
      <PanelRender />
    </Variant>
    <Variant title="Custom slider">
      <CustomSlider />
    </Variant>
    <Variant title="Color block">
      <BlockClick />
    </Variant>
  </Story>
</template>

<style scoped>

</style>
