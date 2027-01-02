import type { AjaxUploaderExpose, UploadProps, VcFile } from './interface'
import { computed, defineComponent, ref } from 'vue'
import AjaxUpload from './AjaxUploader'

function empty() {}

const defaults = {
  component: 'span',
  prefixCls: 'vc-upload',
  data: {},
  headers: {},
  name: 'file',
  onStart: empty,
  onError: empty,
  onSuccess: empty,
  multiple: false,
  beforeUpload: undefined,
  customRequest: undefined,
  withCredentials: false,
  openFileDialogOnClick: true,
  hasControlInside: false,
} satisfies UploadProps

const Upload = defineComponent<UploadProps>(
  (props = defaults, { attrs, expose, slots }) => {
    const uploaderRef = ref<AjaxUploaderExpose>()
    const openFileDialog = () => {
      uploaderRef.value?.openFileDialog()
    }
    const abort = (file?: VcFile) => {
      uploaderRef.value?.abort(file)
    }
    const retry = (file: VcFile) => {
      uploaderRef.value?.retry(file)
    }
    expose({ openFileDialog, abort, retry })

    const mergedProps = computed(() => ({
      ...defaults,
      ...props,
    }))

    return () => (
      <AjaxUpload ref={uploaderRef} {...mergedProps.value} {...attrs as Record<string, unknown>}>
        {slots.default?.()}
      </AjaxUpload>
    )
  },
  { name: 'Upload' },
)

export default Upload
