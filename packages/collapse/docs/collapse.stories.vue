<script setup lang="ts">
import ArrowMotion from './arrow-motion.vue'
import Basic from './basic.vue'
import ChangingItems from './changing-items.vue'
import Contents from './contents.vue'
import Controlled from './controlled.vue'
import CustomIcon from './custom-icon.vue'
import DestroyOnHidden from './destroy-on-hidden.vue'
import Nested from './nested.vue'
import Simple from './simple.vue'
import '../assets/index.less'
</script>

<template>
  <Story title="Collapse">
    <Variant title="Basic">
      <Basic />
    </Variant>

    <Variant title="custom icon">
      <CustomIcon />
    </Variant>

    <Variant title="simple">
      <Simple />
    </Variant>

    <Variant title="Accordion, collapsible, controlled">
      <Controlled />
    </Variant>

    <Variant title="Icon and motion">
      <ArrowMotion />
    </Variant>

    <Variant title="Components as content">
      <Contents />
    </Variant>

    <Variant title="Destroy on hidden, with motion">
      <DestroyOnHidden />
    </Variant>

    <Variant title="Nested">
      <Nested />
    </Variant>

    <Variant title="Changing items">
      <ChangingItems />
    </Variant>
  </Story>
</template>
