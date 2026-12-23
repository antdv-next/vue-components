import type { Ref } from 'vue'
import type { ImageElementProps, PreviewImageElementProps } from '../interface'
import isEqual from '@v-c/util/dist/isEqual'
import { onBeforeUnmount, onMounted, shallowRef, watch } from 'vue'
import { usePreviewGroupContext } from '../context'

let uid = 0

export default function useRegisterImage(
  canPreview: Ref<boolean>,
  data: Ref<ImageElementProps>,
  failed: Ref<boolean>,
) {
  uid += 1
  const id = shallowRef(String(uid))

  const groupContext = usePreviewGroupContext()
  if (!groupContext) {
    return id.value
  }

  let registered: PreviewImageElementProps | undefined
  let unRegister: VoidFunction | undefined

  // `data` is a new object whenever any attr changes. Skip what is still the same, or an image
  // rendered by the preview itself, e.g. in `imageRender`, would keep updating it.
  const register = () => {
    const next = { data: data.value, canPreview: canPreview.value, failed: failed.value }
    if (
      registered?.canPreview === next.canPreview
      && registered.failed === next.failed
      && isEqual(next.data, registered.data, true)
    ) {
      return
    }
    registered = next
    unRegister = groupContext.register(id.value, next)
  }

  // Keep order start
  // Resolve https://github.com/ant-design/ant-design/issues/28881
  // Only need unRegister when component unMount
  onMounted(register)

  watch([canPreview, data, failed], register, { deep: true })

  onBeforeUnmount(() => {
    unRegister?.()
  })

  return id.value
}
