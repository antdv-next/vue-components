<script setup lang="ts">
import ArrowContent from './arrow-content.vue'
import Basic from './basic.vue'
import Content from './content.vue'
import Controlled from './controlled.vue'
import Described from './described.vue'
import FormError from './form-error.vue'
import OnVisibleChange from './on-visible-change.vue'
import Placement from './placement.vue'
import Point from './point.vue'
import ShowArrow from './show-arrow.vue'
import Simple from './simple.vue'
import TwoButtons from './two-buttons.vue'
import Unique from './unique.vue'
</script>

<template>
  <Story title="Tooltip">
    <Variant title="arrowContent">
      <ArrowContent />
    </Variant>
    <Variant title="formError">
      <FormError />
    </Variant>
    <Variant title="onVisibleChange">
      <OnVisibleChange />
    </Variant>
    <Variant title="placement">
      <Placement />
    </Variant>
    <Variant title="point">
      <Point />
    </Variant>
    <Variant title="showArrow">
      <ShowArrow />
    </Variant>
    <Variant title="simple">
      <Simple />
    </Variant>
    <Variant title="twoButtons">
      <TwoButtons />
    </Variant>
    <Variant title="Actions, placements and arrow">
      <Basic />
    </Variant>
    <Variant title="Content as slot, prop and function">
      <Content />
    </Variant>
    <Variant title="Controlled, forceRender and motion">
      <Controlled />
    </Variant>
    <Variant title="Targets and their description">
      <Described />
    </Variant>
    <Variant title="One popup for several targets">
      <Unique />
    </Variant>
  </Story>
</template>
