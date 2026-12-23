<script setup lang="ts">
import AlternativeLabel from './alternativeLabel.vue'
import Basic from './basic.vue'
import Composable from './composable.vue'
import CustomSvgIcon from './custom-svg-icon.vue'
import CustomIcon from './customIcon.vue'
import Dynamic from './dynamic.vue'
import DynamicCurrent from './dynamicCurrent.vue'
import ErrorStep from './errorStep.vue'
import Inline from './inline.vue'
import InlineTip from './inlineTip.vue'
import Layout from './layout.vue'
import NavBase from './nav-base.vue'
import NextStep from './nextStep.vue'
import ProgressDot from './progressDot.vue'
import Simple from './simple.vue'
import SmallSize from './smallSize.vue'
import StepIcon from './stepIcon.vue'
import Vertical from './vertical.vue'
import VerticalSmall from './verticalSmall.vue'
import Wrapper from './wrapper.vue'

import '../assets/index.less'
import '../assets/custom-icon.less'
import '../assets/small.less'
import '../assets/vertical.less'
import '../assets/label-placement.less'
import '../assets/progress-dot.less'
import '../assets/nav.less'
import '../assets/inline.less'
import '../assets/iconfont.less'
</script>

<template>
  <Story title="Steps">
    <Variant title="alternativeLabel">
      <AlternativeLabel />
    </Variant>
    <Variant title="composable">
      <Composable />
    </Variant>
    <Variant title="custom-svg-icon">
      <CustomSvgIcon />
    </Variant>
    <Variant title="customIcon">
      <CustomIcon />
    </Variant>
    <Variant title="dynamic">
      <Dynamic />
    </Variant>
    <Variant title="errorStep">
      <ErrorStep />
    </Variant>
    <Variant title="inline">
      <Inline />
    </Variant>
    <Variant title="nav-base">
      <NavBase />
    </Variant>
    <Variant title="nextStep">
      <NextStep />
    </Variant>
    <Variant title="progressDot">
      <ProgressDot />
    </Variant>
    <Variant title="simple">
      <Simple />
    </Variant>
    <Variant title="smallSize">
      <SmallSize />
    </Variant>
    <Variant title="stepIcon">
      <StepIcon />
    </Variant>
    <Variant title="vertical">
      <Vertical />
    </Variant>
    <Variant title="verticalSmall">
      <VerticalSmall />
    </Variant>
    <Variant title="basic">
      <Basic />
    </Variant>
    <Variant title="layout">
      <Layout />
    </Variant>
    <Variant title="dynamic current">
      <DynamicCurrent />
    </Variant>
    <Variant title="inline with tip">
      <InlineTip />
    </Variant>
    <Variant title="wrapper">
      <Wrapper />
    </Variant>
  </Story>
</template>
