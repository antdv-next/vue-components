<script setup lang="ts">
import { ref } from 'vue'
import Trigger from '../src'
import { motion, placements, popupStyle } from './parts/placements'
import './assets/index.less'

const action = ref<'hover' | 'click'>('hover')
</script>

<template>
  <label><input v-model="action" type="radio" value="hover"> hover</label>
  <label><input v-model="action" type="radio" value="click"> click</label>
  <div style="padding: 40px">
    <Trigger :action="action" popup-placement="bottomLeft" :builtin-placements="placements" :popup-style="popupStyle" :popup-motion="motion">
      <button type="button" class="outer">
        outer
      </button>
      <template #popup>
        <Trigger :action="action" popup-placement="right" :builtin-placements="placements" :popup-style="popupStyle" :popup-motion="motion">
          <button type="button" class="inner">
            inner
          </button>
          <template #popup>
            <span class="innermost">innermost</span>
          </template>
        </Trigger>
      </template>
    </Trigger>
  </div>
  <div style="padding: 40px">
    <Trigger action="hover" popup-placement="top" :builtin-placements="placements" :popup-style="popupStyle" popup="tooltip">
      <Trigger action="click" popup-placement="bottom" :builtin-placements="placements" :popup-style="popupStyle" popup="menu">
        <button type="button" class="shared">
          one target, two triggers
        </button>
      </Trigger>
    </Trigger>
  </div>
</template>
