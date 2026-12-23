<script setup lang="ts">
import { useNotification } from '../src'
import motion from './motion'
import './index.less'

const [api, ContextHolder] = useNotification({ motion, duration: 4.5, showProgress: true, closable: true })
</script>

<template>
  <p>
    <button @click="api.open({ key: 'pause', description: 'Hover stops the countdown. Open again restarts it.' })">
      Pause on hover
    </button>
    <button @click="api.open({ description: 'Hover does not stop it.', pauseOnHover: false })">
      Not paused on hover
    </button>
    <button @click="api.open({ key: 'pause', description: 'It stays now.', duration: 0 })">
      Make the first one stay
    </button>
  </p>
  <ContextHolder />
</template>
