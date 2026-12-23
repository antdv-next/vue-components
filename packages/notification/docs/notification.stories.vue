<script setup lang="ts">
import Content from './content.vue'
import Context from './context.vue'
import Hooks from './hooks.vue'
import Inline from './inline.vue'
import MaxCount from './maxCount.vue'
import MaxCountTopLeft from './maxCountTopLeft.vue'
import OpenUpdateClose from './openUpdateClose.vue'
import ProgressPause from './progressPause.vue'
import RenderNotifications from './renderNotifications.vue'
import ShowProgress from './showProgress.vue'
import Stack from './stack.vue'
import StackConfig from './stackConfig.vue'
</script>

<template>
  <Story title="Notification">
    <Variant title="Context">
      <Context />
    </Variant>

    <Variant title="Hooks">
      <Hooks />
    </Variant>

    <Variant title="MaxCount">
      <MaxCount />
    </Variant>

    <Variant title="ShowProgress">
      <ShowProgress />
    </Variant>

    <Variant title="Stack">
      <Stack />
    </Variant>

    <Variant title="Open, update, close">
      <OpenUpdateClose />
    </Variant>

    <Variant title="Stack that can be turned off">
      <StackConfig />
    </Variant>

    <Variant title="Progress and pause on hover">
      <ProgressPause />
    </Variant>

    <Variant title="Max count at the top left">
      <MaxCountTopLeft />
    </Variant>

    <Variant title="Components and functions as content">
      <Content />
    </Variant>

    <Variant title="renderNotifications and getContainer">
      <RenderNotifications />
    </Variant>

    <Variant title="Notification and NotificationList on their own">
      <Inline />
    </Variant>
  </Story>
</template>
