<script setup lang="ts">
import createNode from '@v-c/util/dist/createNode'
import dayjs from 'dayjs'
import { ref } from 'vue'
import Picker from '../src'
import generateConfig from '../src/generate/dayjs'
import enUS from '../src/locale/en_US'
import Tag from './parts/Tag.vue'

const custom = ref(false)

function tagRender({ label, closable, onClose }: any) {
  return createNode(Tag, () => ({ label, closable, onClick: onClose }))
}
</script>

<template>
  <label><input v-model="custom" type="checkbox" class="custom"> tagRender</label>
  <Picker
    :generate-config="generateConfig"
    :locale="enUS"
    multiple
    :max-tag-count="2"
    :tag-render="custom ? tagRender : undefined"
    :default-value="['2026-09-10', '2026-09-12', '2026-09-14'].map(day => dayjs(day))"
  />
</template>
