<script setup lang="ts">
import createNode from '@v-c/util/dist/createNode'
import { ref } from 'vue'
import Select from '../src'
import LoadMore from './parts/LoadMore.vue'
import './assets/index.less'

const value = ref<string>()
const options = ref<{ value: string, label: string }[]>([])
const loading = ref(false)
const page = ref(1)
const hasMore = ref(true)

function loadMore() {
  if (loading.value || !hasMore.value)
    return

  loading.value = true

  // Simulate API call
  setTimeout(() => {
    const start = (page.value - 1) * 10
    const newOptions = Array.from({ length: 10 }, (_, i) => ({
      value: `option_${start + i}`,
      label: `Option ${start + i + 1}`,
    }))

    options.value = [...options.value, ...newOptions]
    page.value += 1
    loading.value = false

    // Stop loading after 50 items
    if (options.value.length >= 50) {
      hasMore.value = false
    }
  }, 500)
}

// Initial load
loadMore()

function onPopupScroll(e: Event) {
  const target = e.target as HTMLDivElement
  // Load more when scrolled to bottom
  if (target.scrollHeight - target.scrollTop <= target.clientHeight + 50) {
    loadMore()
  }
}

function popupRender(menu: any) {
  return createNode(LoadMore, () => ({ loading: loading.value, hasMore: hasMore.value }), { default: () => menu })
}
</script>

<template>
  <div :style="{ margin: '20px' }">
    <h2>Scroll Loading Demo</h2>

    <Select
      :value="value"
      :style="{ width: '300px' }"
      placeholder="Scroll to load more"
      :options="options"
      :popup-render="popupRender"
      @popup-scroll="onPopupScroll"
      @change="value = $event"
    />
  </div>
</template>
