<script setup lang="ts">
import { getTransitionGroupProps } from '@v-c/util/dist/utils/transition'

const transitionGroupProps = getTransitionGroupProps('move')
</script>

<template>
  <TransitionGroup tag="tbody" v-bind="transitionGroupProps">
    <slot />
  </TransitionGroup>
</template>
