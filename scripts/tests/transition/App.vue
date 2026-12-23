<script setup lang="ts">
import { getTransitionGroupProps, getTransitionProps } from '@v-c/util/dist/utils/transition'
import { shallowRef } from 'vue'

const log: string[] = []
function hooks(name: string) {
  return {
    onBeforeEnter: () => log.push(`${name} before-enter`),
    onAfterEnter: () => log.push(`${name} after-enter`),
    onBeforeLeave: () => log.push(`${name} before-leave`),
    onAfterLeave: () => log.push(`${name} after-leave`),
  }
}

const mounted = shallowRef(true)
const visible = shallowRef(true)
const items = shallowRef(['a', 'b', 'c'])
const box = getTransitionProps('fade', hooks('box'))
const kept = getTransitionProps('fade', hooks('kept'))
const list = getTransitionGroupProps('fade', hooks('item'))

;(globalThis as any).app = { log, mounted, visible, items }
</script>

<template>
  <Transition v-bind="box">
    <div v-if="mounted" id="box" />
  </Transition>
  <Transition v-bind="kept">
    <div v-show="visible" id="kept" />
  </Transition>
  <TransitionGroup v-bind="list" id="list" tag="ul">
    <li v-for="item in items" :id="item" :key="item">
      {{ item }}
    </li>
  </TransitionGroup>
</template>

<style>
.fade-enter { opacity: 0; }
.fade-enter-active { opacity: 1; transition: opacity 120ms linear; }
.fade-leave { opacity: 1; }
.fade-leave-active { opacity: 0; transition: opacity 120ms linear; }
.fade-move { transition: transform 120ms linear; }
li { height: 20px; }
li.fade-leave-active { position: absolute; }
</style>
