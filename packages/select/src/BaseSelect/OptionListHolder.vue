<script setup lang="ts">
import type { Ref } from 'vue'

/** Vapor only, see `useOptionList.vapor.ts`: a ref needs a template there. */
defineOptions({ name: 'OptionListHolder' })

const props = defineProps<{
  optionList: any
  listRef: Ref<any>
}>()

let current: any
function setList(list: any) {
  const { listRef } = props
  // The list of the next run may be there before this one is gone
  if (list)
    listRef.value = current = list
  else if (listRef.value === current)
    listRef.value = undefined
}
</script>

<template>
  <component :is="optionList" :ref="setList" />
</template>
