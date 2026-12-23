<script setup lang="ts">
import { ref } from 'vue'
import Image from '../src'
import images from './parts/images'
import icons from './parts/textIcons'

const caption = ref('caption')
</script>

<template>
  <input v-model="caption">
  <p>
    <Image :src="images[0]" :width="200" :preview="{ icons, focusTrap: false }">
      <template #image="{ imageNode, transform }">
        <component :is="imageNode" />
        <span style="position: absolute; top: 20px; color: #fff">{{ caption }} {{ transform.scale }}</span>
      </template>
      <template #actions="{ actionsNode, icons: nodes, actions, transform }">
        <component :is="actionsNode" />
        <component :is="nodes.rotateRightIcon" />
        <button type="button" @click="actions.onReset()">
          reset {{ transform.rotate }}
        </button>
        <button type="button" @click="actions.onClose()">
          close
        </button>
      </template>
    </Image>
  </p>
</template>
