import type { Ref } from 'vue'
import type { SlideData, SliderProps, SliderSlots } from '../interface'
import warning from '@v-c/util/dist/warning'
// @ts-expect-error `currentInstance` is only in Vue 3.6
import { computed, currentInstance } from 'vue'
import { getInnerProps, groupSlides } from '../utils/groupSlides'

/** Whether the parent sets `items`, which may have no value yet. */
function hasItems() {
  const { $: sources = [], ...rawProps } = currentInstance?.rawProps ?? {}
  return [rawProps, ...sources].some(source => 'items' in ((typeof source === 'function' ? source() : source) ?? {}))
}

/**
 * `useSlides` for Vapor. A node can be in one place only, while a slide and its copies are
 * several, so the slot is rendered from the data of `items` for each of them.
 */
export default function useSlides(
  props: SliderProps,
  slots: SliderSlots,
  settings: Ref<Record<string, any> | 'unslick'>,
) {
  warning(!!props.items || !slots.default || hasItems(), 'The slides of Slick cannot be given as child elements in Vapor, because some are shown several times. Use `items`, and render one slide in the default slot.')

  const sliderProps = computed(() => {
    const current = settings.value as Record<string, any>
    const slides = groupSlides<any, SlideData>(props.items ?? [], current, (rows, key) => ({
      key,
      rows: rows.map(row => row.map(({ child, index }) => ({ item: child, index }))),
    }))
    return getInnerProps(current, slides)
  })

  return {
    /** The template has a `<slot />` for each item instead. */
    renderChildren: undefined,
    getSliderProps: () => sliderProps.value,
  }
}
