<script setup lang="ts">
import createNode from '@v-c/util/dist/createNode'
import TreeSelect from '../src'
import SvgIcon from './parts/SvgIcon.vue'
import TextSpan from './parts/TextSpan.vue'
import { gData } from './utils/dataUtil'
import './assets/index.less'

const bubblePath
  = 'M632 888H392c-4.4 0-8 3.6-8 8v32c0 '
    + '17.7 14.3 32 32 32h192c17.7 0 32-14.3 32-32v-3'
    + '2c0-4.4-3.6-8-8-8zM512 64c-181.1 0-328 146.9-3'
    + '28 328 0 121.4 66 227.4 164 284.1V792c0 17.7 1'
    + '4.3 32 32 32h264c17.7 0 32-14.3 32-32V676.1c98'
    + '-56.7 164-162.7 164-284.1 0-181.1-146.9-328-32'
    + '8-328z m127.9 549.8L604 634.6V752H420V634.6l-3'
    + '5.9-20.8C305.4 568.3 256 484.5 256 392c0-141.4'
    + ' 114.6-256 256-256s256 114.6 256 256c0 92.5-49'
    + '.4 176.3-128.1 221.8z'

const clearPath
  = 'M793 242H366v-74c0-6.7-7.7-10.4-12.9'
    + '-6.3l-142 112c-4.1 3.2-4.1 9.4 0 12.6l142 112c'
    + '5.2 4.1 12.9 0.4 12.9-6.3v-74h415v470H175c-4.4'
    + ' 0-8 3.6-8 8v60c0 4.4 3.6 8 8 8h618c35.3 0 64-'
    + '28.7 64-64V306c0-35.3-28.7-64-64-64z'

const arrowPath
  = 'M765.7 486.8L314.9 134.7c-5.3-4.1'
    + '-12.9-0.4-12.9 6.3v77.3c0 4.9 2.3 9.6 6.1 12.6l36'
    + '0 281.1-360 281.1c-3.9 3-6.1 7.7-6.1 12.6V883c0 6'
    + '.7 7.7 10.4 12.9 6.3l450.8-352.1c16.4-12.8 16.4-3'
    + '7.6 0-50.4z'

function switcherIcon(obj: any) {
  return createNode(SvgIcon, () => ({
    path: arrowPath,
    style: { cursor: 'pointer', backgroundColor: 'white' },
    svgStyle: { transform: obj.isLeaf ? 'rotate(270deg)' : `rotate(${obj.expanded ? 90 : 0}deg)` },
  }))
}

const suffixIcon = () => createNode(SvgIcon, () => ({ path: bubblePath }))
const clearIcon = () => createNode(SvgIcon, () => ({ path: clearPath }))
const removeIcon = () => createNode(SvgIcon, () => ({ path: clearPath }))

const iconProps = {
  suffixIcon,
  clearIcon,
  removeIcon,
  switcherIcon,
}

const renderPlaceholder = () => createNode(TextSpan, () => ({ text: 'Please Select' }))
</script>

<template>
  <div class="custom-icon-demo" :style="{ margin: '20px' }">
    <h2>Single</h2>
    <TreeSelect
      :tree-data="gData"
      :placeholder="renderPlaceholder"
      transition-name="vc-tree-select-dropdown-slide-up"
      :style="{ width: '300px' }"
      :popup-style="{ maxHeight: '200px', overflow: 'auto', zIndex: 1500 }"
      show-search
      allow-clear
      v-bind="iconProps"
    />

    <h2 :style="{ marginTop: '20px' }">
      Multiple
    </h2>
    <TreeSelect
      :tree-data="gData"
      multiple
      :placeholder="renderPlaceholder"
      transition-name="vc-tree-select-dropdown-slide-up"
      :style="{ width: '300px' }"
      :popup-style="{ maxHeight: '200px', overflow: 'auto', zIndex: 1500 }"
      show-search
      allow-clear
      v-bind="iconProps"
    />
  </div>
</template>
