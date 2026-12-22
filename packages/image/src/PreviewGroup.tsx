import type { VueNode } from '@v-c/util/dist/type'
import type { CSSProperties } from 'vue'
import type { TransformType } from './hooks/useImageTransform'
import type { ImgInfo } from './Image'
import type { ImageElementProps, OnGroupPreview } from './interface'
import type { InternalPreviewConfig, PreviewProps, PreviewSemanticName } from './Preview'
import useMergedState from '@v-c/util/dist/hooks/useMergedState'
import { computed, defineComponent, shallowRef, toRef, watch } from 'vue'
import { usePreviewGroupProvider } from './context'
import usePreviewItems from './hooks/usePreviewItems'
import Preview from './Preview/index'

export interface GroupPreviewConfig extends Omit<InternalPreviewConfig, 'imageRender'> {
  current?: number
  imageRender?: (
    originalNode: VueNode,
    info: { transform: TransformType, current: number, image: ImgInfo },
  ) => VueNode
  onOpenChange?: (value: boolean, info: { current: number }) => void
  onChange?: (current: number, prevCurrent: number) => void
}

export interface PreviewGroupProps {
  previewPrefixCls?: string
  classNames?: {
    popup?: Partial<Record<PreviewSemanticName, string>>
  }

  styles?: {
    popup?: Partial<Record<PreviewSemanticName, CSSProperties>>
  }

  icons?: PreviewProps['icons']
  items?: (string | ImageElementProps)[]
  fallback?: string
  preview?: boolean | GroupPreviewConfig
  children?: VueNode
}

const defaults = {
  previewPrefixCls: 'vc-image-preview',
  icons: {},
} as any

const PreviewGroup = defineComponent<PreviewGroupProps>(
  (props = defaults, { slots, emit }) => {
    const mergedPreviewConfig = computed<GroupPreviewConfig>(() => {
      if (props.preview && typeof props.preview === 'object') {
        return props.preview as any
      }
      return {} as any
    })

    const previewOpen = computed(() => mergedPreviewConfig.value.open)
    const previewCurrent = computed(() => mergedPreviewConfig.value.current)

    const canPreview = computed(() => props.preview !== false && props.preview !== null)

    // ========================== Items ===========================
    const [mergedItems, register, fromItems, isSrcFailed] = usePreviewItems(toRef(props, 'items'))

    // ========================= Preview ==========================
    const [current, setCurrent] = useMergedState<number>(0, {
      value: previewCurrent as any,
    })

    const srcFailed = computed(() => isSrcFailed(mergedItems.value[current.value]?.data.src))

    const keepOpenIndex = shallowRef(false)

    // >>> Visible
    const [isShowPreview, setShowPreview] = useMergedState<boolean>(!!previewOpen.value, {
      value: previewOpen as any,
    })

    const triggerShowPreview = (next: boolean) => {
      const prev = isShowPreview.value
      setShowPreview(next)

      if (next !== prev) {
        mergedPreviewConfig.value.onOpenChange?.(next, { current: current.value })
      }
    }

    // >>> Position
    const mousePosition = shallowRef<null | { x: number, y: number }>(null)

    const onPreviewFromImage: OnGroupPreview = (id, imageSrc, mouseX, mouseY) => {
      if (!canPreview.value) {
        return
      }

      const itemsList = mergedItems.value
      const index = fromItems.value
        ? itemsList.findIndex(item => item.data.src === imageSrc)
        : itemsList.findIndex(item => item.id === id)

      setCurrent(index < 0 ? 0 : index)
      triggerShowPreview(true)
      mousePosition.value = { x: mouseX, y: mouseY }
      keepOpenIndex.value = true
    }

    // Reset current when reopen
    watch(isShowPreview, (open) => {
      if (open) {
        if (!keepOpenIndex.value) {
          setCurrent(0)
        }
      }
      else {
        keepOpenIndex.value = false
      }
    })

    watch(canPreview, (enabled) => {
      if (!enabled) {
        setShowPreview(false)
      }
    })

    // ========================== Events ==========================
    const onInternalChange: GroupPreviewConfig['onChange'] = (next, prev) => {
      setCurrent(next)
      mergedPreviewConfig.value.onChange?.(next, prev)
      emit('change', next, prev)
    }

    const onPreviewClose = () => {
      triggerShowPreview(false)
      mousePosition.value = null
    }

    // ========================= Context ==========================
    usePreviewGroupProvider({
      register,
      onPreview: onPreviewFromImage,
      canPreview,
    })

    // ========================== Render ==========================
    // A component of its own, so that a change of the registered images or the current one
    // only renders the preview. Rendering the default slot again would render the images again,
    // and one that registers something new each time would never stop.
    const GroupPreview = defineComponent(
      () => () => {
        const itemsList = mergedItems.value
        const currentItem = itemsList[current.value]
        const { src, ...imgCommonProps } = currentItem?.data || ({} as any)

        const countRender = slots.countRender
          ? ((currentNum: number, total: number) => slots.countRender?.(currentNum, total)) as any
          : mergedPreviewConfig.value.countRender

        const previewConfig = mergedPreviewConfig.value as any
        const {
          open: _open,
          current: _current,
          onOpenChange: _onOpenChange,
          onChange: _onChange,
          ...restPreviewConfig
        } = previewConfig

        return (
          <Preview
            aria-hidden={!isShowPreview.value}
            open={isShowPreview.value}
            prefixCls={props.previewPrefixCls}
            onClose={onPreviewClose}
            mousePosition={mousePosition.value}
            imgCommonProps={imgCommonProps}
            src={src}
            srcFailed={srcFailed.value}
            fallback={props.fallback}
            icons={props.icons}
            current={current.value}
            count={itemsList.length}
            onChange={onInternalChange as any}
            {...restPreviewConfig}
            countRender={countRender}
            classNames={props.classNames?.popup}
            styles={props.styles?.popup}
            v-slots={slots}
          />
        )
      },
      { name: 'ImagePreviewGroupPreview', inheritAttrs: false },
    )

    return () => (
      <>
        {slots.default?.()}
        {/* Passing the slots renders the preview again along with the group */}
        {canPreview.value && <GroupPreview v-slots={slots} />}
      </>
    )
  },
  {
    name: 'ImagePreviewGroup',
    inheritAttrs: false,
    emits: ['change'],
  },
)

export default PreviewGroup
