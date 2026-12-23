<script setup lang="ts">
import { UniqueProvider } from '@v-c/trigger'
import Tooltip from '../src'
import './assets/bootstrap.less'
</script>

<template>
  <UniqueProvider>
    <div style="display: flex; gap: 40px; padding: 80px">
      <Tooltip v-for="i in 4" :key="i" unique placement="top" :mouse-leave-delay="0.2" :overlay="`Tooltip ${'of a target '.repeat(i)}`">
        <button type="button">
          target {{ i }}
        </button>
      </Tooltip>
    </div>
  </UniqueProvider>
</template>
