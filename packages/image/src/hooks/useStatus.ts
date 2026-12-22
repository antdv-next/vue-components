import type { Ref } from 'vue'
import { computed, shallowRef, watch, watchEffect } from 'vue'
import { isImageValid } from '../util'

export type ImageStatus = 'normal' | 'error' | 'loading'

export default function useStatus(options: {
  src: Ref<string | undefined>
  fallback?: Ref<string | undefined>
  onError?: (e: Event) => void
  /** Checking the src requests it, so nothing is checked while this is false. */
  enabled?: Ref<boolean | undefined>
  /** The src has failed elsewhere, so it is taken as failed until it is checked here. */
  failed?: Ref<boolean | undefined>
}) {
  const { src, fallback, onError, enabled, failed } = options

  // Only tracks the image itself. Whether a placeholder is shown meanwhile is up to the render,
  // so that one added while the image is loading still shows up.
  const status = shallowRef<ImageStatus>('loading')

  // The src was checked here and is available, even if it has failed elsewhere before
  const isAvailable = shallowRef(false)

  const isError = computed(() =>
    status.value === 'error' || (!!failed?.value && !isAvailable.value),
  )

  let imgEle: HTMLImageElement | null | undefined

  // Whether the current src failed, as told by the image itself and by `isImageValid`
  let isErrorFired = false
  let isInvalid = false
  // The error event was fired here instead of by the browser
  let isErrorSimulated = false
  // The image was complete before it was mounted, so its events are gone, e.g. before hydration
  let isEventMissed = false

  // https://github.com/react-component/image/pull/187
  watchEffect((onCleanup) => {
    if (enabled && !enabled.value) {
      return
    }

    let isCurrentSrc = true
    let errorTimer: ReturnType<typeof setTimeout> | undefined
    isErrorFired = false
    isInvalid = false
    isErrorSimulated = false
    isEventMissed = false

    isImageValid(src.value || '').then((isValid) => {
      // https://github.com/ant-design/ant-design/issues/44948
      // If src changes, the previous setStatus should not be triggered
      if (!isCurrentSrc) {
        return
      }
      if (!isValid) {
        isInvalid = true

        const willReplace = !!src.value && !!fallback?.value && fallback.value !== src.value
        if (
          !onError
          || !imgEle
          // The image may load one of these, so whether it failed is unknown
          || imgEle.srcset
          || !willReplace
          || isErrorFired
          || status.value !== 'loading'
        ) {
          status.value = 'error'
          return
        }

        // The image has usually failed by now too, with its error event still queued. Replacing
        // the src makes Chromium and WebKit drop the event, and Firefox fire it when the image
        // already has the src of the fallback. So `onImgError` shows the fallback instead.
        const fireError = () => {
          if (!isErrorFired && status.value === 'loading') {
            isErrorSimulated = true
            imgEle?.dispatchEvent(new Event('error'))
          }
        }
        if (imgEle.complete && !isEventMissed) {
          // In case the event does not come
          errorTimer = setTimeout(fireError, 100)
        }
        else {
          // Missed, or still loading, or not started yet like a lazy one. No need to wait for it
          fireError()
        }
        return
      }

      isAvailable.value = true
      if (status.value === 'loading' && imgEle?.complete) {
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
      clearTimeout(errorTimer)
    })
  })

  watch(
    () => src.value,
    () => {
      status.value = 'loading'
      isAvailable.value = false
    },
  )

  const onLoad = () => {
    status.value = 'normal'
  }

  const onImgError = (e: Event) => {
    // The fallback was removed meanwhile, so the image went on and failed on its own
    if (isErrorSimulated && isErrorFired && imgEle?.getAttribute('src') === src.value) {
      return
    }
    if (isInvalid) {
      status.value = 'error'
    }
    isErrorFired = true
    onError?.(e)
  }

  const getImgRef = (img?: HTMLImageElement | null) => {
    if (img && !imgEle) {
      isEventMissed = img.complete
    }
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

  return [getImgRef, srcAndOnload, status, isError, onImgError] as const
}
