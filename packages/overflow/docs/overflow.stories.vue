<script setup lang="ts">
import Basic from './basic.vue'
import Blink from './blink.vue'
import FillWidth from './fill-width.vue'
import Functions from './functions.vue'
import Menu from './menu.vue'
import PrefixSuffix from './prefix-suffix.vue'
import RawRender from './raw-render.vue'
import Slots from './slots.vue'
import Tags from './tags.vue'

import './assets/index.less'
import './assets/common.less'
</script>

<template>
  <Story title="Overflow">
    <Variant title="basic">
      <Basic />
    </Variant>
    <Variant title="blink">
      <Blink />
    </Variant>
    <Variant title="fill-width">
      <FillWidth />
    </Variant>
    <Variant title="prefix-suffix">
      <PrefixSuffix />
    </Variant>
    <Variant title="raw-render">
      <RawRender />
    </Variant>
    <Variant title="slots">
      <Slots />
    </Variant>
    <Variant title="raw items (Menu)">
      <Menu />
    </Variant>
    <Variant title="tags with an input (Select)">
      <Tags />
    </Variant>
    <Variant title="render functions">
      <Functions />
    </Variant>
  </Story>
</template>
