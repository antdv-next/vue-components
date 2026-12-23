<script setup lang="ts">
import type { AjaxUploaderExpose, UploadProps, VcFile } from './interface'
import { ref } from 'vue'
import AjaxUpload from './AjaxUploader.vue'

defineOptions({ name: 'Upload', inheritAttrs: false })

const props = withDefaults(defineProps<UploadProps>(), {
  component: 'span',
  prefixCls: 'vc-upload',
  data: () => ({}),
  headers: () => ({}),
  name: 'file',
  disabled: undefined,
  directory: undefined,
  onStart: empty,
  onError: empty,
  onSuccess: empty,
  multiple: false,
  beforeUpload: undefined,
  customRequest: undefined,
  withCredentials: false,
  openFileDialogOnClick: true,
  hasControlInside: false,
  pastable: undefined,
})

const uploaderRef = ref<AjaxUploaderExpose>()

function abort(file?: VcFile) {
  uploaderRef.value?.abort(file)
}

function retry(file: VcFile) {
  uploaderRef.value?.retry(file)
}

defineExpose({ abort, retry })
</script>

<script lang="ts">
function empty() {}
</script>

<template>
  <AjaxUpload ref="uploaderRef" v-bind="{ ...props, ...($attrs as object) }">
    <slot />
  </AjaxUpload>
</template>
