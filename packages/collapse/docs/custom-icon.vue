<script setup lang="ts">
import type { TransitionProps } from 'vue'
import type { CollapseProps } from '../src/index'
import createNode from '@v-c/util/dist/createNode'
import { ref, watch } from 'vue'
import Collapse from '../src/index'
import ExpandIcon from './parts/ExpandIcon.vue'
import NameForm from './parts/NameForm.vue'
import Paragraph from './parts/Paragraph.vue'

const initLength = 3

const text = `
  A dog is a type of domesticated animal.
  Known for its loyalty and faithfulness,
  it can be found as a welcome guest in many households across the world.
`

function random() {
  return parseInt((Math.random() * 10).toString(), 10) + 1
}

// Read inside of the getter, so that Vapor turns the icon instead of making another one
function expandIcon(panel: { isActive?: boolean }) {
  return createNode(ExpandIcon, () => ({ isActive: panel.isActive }))
}

const rerender = ref(0)
const accordion = ref(false)
const activeKey = ref<CollapseProps['activeKey']>(['4'])

const time = ref(random())
watch(
  () => [rerender.value, accordion.value, activeKey.value],
  () => {
    time.value = random()
  },
)

function handleSetActiveKey(e: CollapseProps['activeKey']) {
  activeKey.value = e
}

function getCollapsedHeight(el: Element) {
  const { style } = el as HTMLElement
  style.height = '0'
  style.opacity = '0'
}
function getRealHeight(el: Element) {
  const { style } = el as HTMLElement
  console.log(el.scrollHeight)
  style.height = `${el.scrollHeight}px`
  style.opacity = '1'
}
function getCurrentHeight(el: Element) {
  const { style, offsetHeight } = el as HTMLElement
  style.height = `${offsetHeight}px`
}

function skipOpacityTransition(el: Element) {
  (el as HTMLElement).style.height = ''
}
const openMotion: TransitionProps = {
  name: 'vc-collapse',
  onBeforeEnter: getCollapsedHeight,
  onEnter: getRealHeight,
  onAfterEnter: skipOpacityTransition,
  onBeforeLeave: getCurrentHeight,
  onLeave: getCollapsedHeight,
  onAfterLeave: skipOpacityTransition,
}

const items: CollapseProps['items'] = [
  ...Array.from({ length: initLength }, (_, i) => ({
    label: `This is panel header ${i + 1}`,
    key: i + 1,
    children: () => createNode(Paragraph, () => ({ text: text.repeat(time.value) })),
  })),
  {
    label: `This is panel header ${initLength + 1}`,
    key: initLength + 1,
    children: () => createNode(Collapse, () => ({
      defaultActiveKey: '1',
      expandIcon,
      items: [
        {
          label: 'This is panel nest panel',
          key: '1',
          children: () => createNode(Paragraph, () => ({ text })),
        },
      ],
    })),
  },
  {
    label: `This is panel header ${initLength + 2}`,
    key: initLength + 2,
    children: () => createNode(Collapse, () => ({
      defaultActiveKey: '1',
      items: [
        {
          label: 'This is panel nest panel',
          children: () => createNode(NameForm),
        },
      ],
    })),
  },
]
</script>

<template>
  <button type="button" @click="rerender += 1">
    reRender
  </button>
  <br>
  <br>
  <button type="button" @click="accordion = !accordion">
    {{ accordion ? "Mode: accordion" : "Mode: collapse" }}
  </button>
  <br>
  <br>
  <button type="button" @click="activeKey = ['2']">
    active header 2
  </button>
  <br>
  <br>

  <Collapse
    :accordion="accordion"
    :active-key="activeKey"
    :expand-icon="expandIcon"
    :open-motion="openMotion"
    :items="items"
    @change="handleSetActiveKey"
  />
</template>
