<script setup lang="ts">
import type { TransitionProps } from 'vue'
import type { FlattenNode, MotionTreeNodeProps } from './interface'
import { getTransitionProps } from '@v-c/util/dist/utils/transition'
import { computed, inject, onBeforeUnmount, ref, watch } from 'vue'
import { TreeContextKey } from './contextTypes'
import TreeNode from './TreeNode.vue'
import { getTreeNodeProps } from './utils/dataUtil'

/** Shows the nodes that are being expanded or collapsed. */
defineOptions({ name: 'MotionTreeNode', inheritAttrs: false })

const props = defineProps<MotionTreeNodeProps>()

const context = inject(TreeContextKey, null as any)

let hideTimer: ReturnType<typeof setTimeout> | null = null

let motionEndTriggered = false
const visible = ref(true)

const targetVisible = computed(() => props.motionType !== 'hide')

function clearHideTimer() {
  if (hideTimer) {
    clearTimeout(hideTimer)
    hideTimer = null
  }
}

function triggerMotionEnd() {
  if (!motionEndTriggered) {
    motionEndTriggered = true
    props.onMotionEnd?.()
  }
}

onBeforeUnmount(() => {
  clearHideTimer()
  triggerMotionEnd()
})

props.onMotionStart?.()

watch(
  () => props.motionNodes,
  () => {
    if (targetVisible.value !== visible.value) {
      visible.value = true
      clearHideTimer()
      // Always ensure at least one frame rendered for leave motion
      if (!targetVisible.value) {
        hideTimer = setTimeout(() => {
          visible.value = false
          hideTimer = null
        })
      }
    }
  },
  {
    immediate: true,
    flush: 'post',
  },
)

function onVisibleChanged(newVisible: boolean) {
  if (targetVisible.value === newVisible) {
    triggerMotionEnd()
  }
}

/** Not an extra listener in the template: Vapor would only call that one. */
function mergeHook(hook: any, onChanged: () => void) {
  return (el: Element) => {
    [hook].flat().forEach(fn => fn?.(el))
    onChanged()
  }
}

const treeNodeMotionProps = computed<TransitionProps>(() => {
  const { motion, motionType } = props
  const transitionProps = getTransitionProps(motion?.name, {
    ...motion,
    appear: motionType === 'show',
  }) as TransitionProps
  return {
    ...transitionProps,
    onAfterEnter: mergeHook(transitionProps.onAfterEnter, () => onVisibleChanged(true)),
    onAfterLeave: mergeHook(transitionProps.onAfterLeave, () => onVisibleChanged(false)),
  }
})

function getMotionNodeProps(treeNode: FlattenNode) {
  const { data: nodeData, title, key, isStart, isEnd } = treeNode

  const restProps: Record<string, any> = { ...nodeData }
  delete restProps.children
  delete restProps.key

  return {
    ...restProps,
    ...getTreeNodeProps(key, props.treeNodeRequiredProps),
    title,
    active: false,
    data: nodeData,
    isStart,
    isEnd,
    treeId: props.treeId,
  }
}
</script>

<template>
  <Transition v-bind="treeNodeMotionProps">
    <div v-if="visible" :class="`${context?.prefixCls}-treenode-motion`">
      <TreeNode v-for="treeNode in motionNodes" :key="treeNode.key" v-bind="getMotionNodeProps(treeNode)" />
    </div>
  </Transition>
</template>
