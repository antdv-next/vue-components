<script setup lang="ts">
import { inlineMotion, motionMap } from './parts/antdMotions'
import CommonMenu from './parts/CommonMenu.vue'
import './assets/index.less'
</script>

<template>
  <div :style="{ margin: '20px' }">
    <h2>antd menu</h2>
    <div>
      <h3>horizontal</h3>

      <div :style="{ margin: '20px' }">
        <CommonMenu mode="horizontal" :default-motions="motionMap" />
      </div>

      <h3>horizontal and click</h3>

      <div :style="{ margin: '20px' }">
        <CommonMenu
          mode="horizontal"
          :default-motions="motionMap"
          trigger-sub-menu-action="click"
          update-children-and-overflowed-indicator
        />
      </div>

      <h3>vertical</h3>

      <div :style="{ margin: '20px', width: '200px' }">
        <CommonMenu mode="vertical" :default-motions="motionMap" />
      </div>

      <h3>inline</h3>

      <div :style="{ margin: '20px', width: '400px' }">
        <CommonMenu mode="inline" :default-open-keys="['1']" :motion="inlineMotion" />
      </div>
    </div>
  </div>
</template>
