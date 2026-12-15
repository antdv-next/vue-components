import type { Ref } from 'vue'
import { computed, shallowRef, watch, watchEffect } from 'vue'
import { isImageValid } from '../util'

export type ImageStatus = 'normal' | 'error' | 'loading'

export default function useStatus(options: {
  src: Ref<string | undefined>
  fallback?: Ref<string | undefined>
}) {
  const { src, fallback } = options

  // Only tracks the image itself. Whether a placeholder is shown meanwhile is up to the render,
  // so that one added while the image is loading still shows up.
  const status = shallowRef<ImageStatus>('loading')

  const isError = computed(() => status.value === 'error')

  let imgEle: HTMLImageElement | null | undefined

  // https://github.com/react-component/image/pull/187
  watchEffect((onCleanup) => {
    let isCurrentSrc = true

    isImageValid(src.value || '').then((isValid) => {
      // https://github.com/ant-design/ant-design/issues/44948
      // If src changes, the previous setStatus should not be triggered
      if (!isCurrentSrc) {
        return
      }
      if (!isValid) {
        status.value = 'error'
      }
      else if (status.value === 'loading' && imgEle?.complete) {
        // The load event can be missed, e.g. before hydration
        if (imgEle.naturalWidth || imgEle.naturalHeight) {
          status.value = 'normal'
        }
        else {
          // No size, which is either a failed image or one that reports none, like an SVG
          // without width and height in some Firefox versions. Only `decode` tells them apart.
          imgEle.decode?.().then(() => {
            if (isCurrentSrc) {
              status.value = 'normal'
            }
          }, () => {})
        }
      }
    })

    onCleanup(() => {
      isCurrentSrc = false
    })
  })

  watch(
    () => src.value,
    () => {
      status.value = 'loading'
    },
  )

  const onLoad = () => {
    status.value = 'normal'
  }

  const getImgRef = (img?: HTMLImageElement | null) => {
    imgEle = img
    // Runs while rendering, so what it reads can render the component again. `isError` stays
    // the same when the image is loaded, `status` does not.
    if (
      !isError.value
      && img?.complete
      && (img.naturalWidth || img.naturalHeight)
    ) {
      onLoad()
    }
  }

  const srcAndOnload = computed(() => {
    if (isError.value && fallback?.value) {
      return { src: fallback.value }
    }
    return { onLoad, src: src.value }
  })

  return [getImgRef, srcAndOnload, status, isError] as const
}
