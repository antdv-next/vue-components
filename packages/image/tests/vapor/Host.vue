<script setup lang="ts">
import { shallowRef } from 'vue'
import Image, { PreviewGroup } from '../../src'

const props = defineProps<{ group?: boolean, custom?: boolean }>()

const list = shallowRef(['/a.png', '/b.png'])
const label = shallowRef('one')

defineExpose({ list, label })
</script>

<template>
  <PreviewGroup v-if="props.group">
    <Image v-for="src in list" :key="src" :src="src" :alt="src" />
    <template v-if="custom" #image="{ imageNode, current }">
      <figure :title="`${label} ${current}`">
        <component :is="imageNode" />
      </figure>
    </template>
    <template v-if="custom" #actions="{ icons, actions, current, total, image }">
      <nav>
        <component :is="icons.prevIcon" />
        <component :is="icons.nextIcon" />
        <button class="jump" @click="actions.onActive(1)">
          {{ `${current} ${total} ${image.url}` }}
        </button>
      </nav>
    </template>
    <template v-if="custom" #count="{ current, total }">
      <b>{{ `${label} ${current} of ${total}` }}</b>
    </template>
  </PreviewGroup>
  <Image v-else src="/a.png" alt="a">
    <template #placeholder>
      <i>loading</i>
    </template>
    <template #cover>
      <em>{{ label }}</em>
    </template>
    <template v-if="custom" #image="{ imageNode, transform }">
      <figure :title="`${label} ${transform.rotate}`">
        <component :is="imageNode" />
      </figure>
    </template>
    <template v-if="custom" #actions="{ actionsNode, actions, transform }">
      <nav>
        <component :is="actionsNode" />
        <button class="turn" @click="actions.onRotateRight()">
          {{ transform.rotate }}
        </button>
      </nav>
    </template>
  </Image>
</template>
