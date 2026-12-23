<script setup lang="ts">
import AntdSwitch from './antd-switch.vue'
import Antd from './antd.vue'
import Children from './children.vue'
import Contents from './contents.vue'
import CustomIcon from './custom-icon.vue'
import Focus from './focus.vue'
import Modes from './modes.vue'
import Overflow from './overflow.vue'
import './assets/index.less'
</script>

<template>
  <Story title="Menu">
    <Variant title="antd">
      <Antd />
    </Variant>
    <Variant title="antd-switch">
      <AntdSwitch />
    </Variant>
    <Variant title="custom-icon">
      <CustomIcon />
    </Variant>
    <Variant title="Modes, inlineCollapsed, controlled, motion">
      <Modes />
    </Variant>
    <Variant title="Horizontal overflow">
      <Overflow />
    </Variant>
    <Variant title="Components as content">
      <Contents />
    </Variant>
    <Variant title="Child elements">
      <Children />
    </Variant>
    <Variant title="Focus and keyboard">
      <Focus />
    </Variant>
  </Story>
</template>
