<script setup lang="ts">
import AllowClear from './allow-clear.vue'
import AutoSizeSwitch from './auto-size-switch.vue'
import AutoSize from './auto-size.vue'
import Clear from './clear.vue'
import Controlled from './controlled.vue'
import Count from './count.vue'
import Methods from './methods.vue'
import ShowCount from './show-count.vue'
import Simple from './simple.vue'

import './assets/index.less'
</script>

<template>
  <Story title="Textarea">
    <Variant title="Simple">
      <Simple />
    </Variant>
    <Variant title="Auto Size">
      <AutoSize />
    </Variant>
    <Variant title="Allow Clear">
      <AllowClear />
    </Variant>
    <Variant title="Show Count">
      <ShowCount />
    </Variant>
    <Variant title="Controlled">
      <Controlled />
    </Variant>
    <Variant title="Auto Size Switch">
      <AutoSizeSwitch />
    </Variant>
    <Variant title="Count">
      <Count />
    </Variant>
    <Variant title="Clear">
      <Clear />
    </Variant>
    <Variant title="Methods">
      <Methods />
    </Variant>
  </Story>
</template>
