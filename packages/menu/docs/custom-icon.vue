<script setup lang="ts">
import { inlineMotion } from './parts/antdMotions'
import CustomIconMenu from './parts/CustomIconMenu.vue'
import './assets/index.less'

const motion = { ...inlineMotion, name: 'rc-menu-collapse' }
</script>

<template>
  <div :style="{ margin: '20px' }">
    <h2>Antd menu - Custom icon</h2>
    <div>
      <h3>vertical</h3>
      <div :style="{ margin: '20px', width: '200px' }">
        <CustomIconMenu mode="vertical" />
      </div>
      <h3>inline</h3>
      <div :style="{ margin: '20px', width: '400px' }">
        <CustomIconMenu mode="inline" :default-open-keys="['1']" :motion="motion" />
      </div>
    </div>
  </div>
</template>
