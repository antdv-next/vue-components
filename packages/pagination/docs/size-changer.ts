import type { SizeChangerRender } from '../src/interface'
import createNode from '@v-c/util/dist/createNode'
import SizeSelect from './parts/SizeSelect.vue'

export interface SizeChangerOption {
  label: string
  value: string | number
}

export interface SizeChangerSelectProps {
  class?: any
  className?: any
  options?: SizeChangerOption[]
  onChange?: (value: string | number, event: Event) => void
  [key: string]: any
}

/** Reads everything in the function for the props, so that the select stays while they change. */
export function getSizeChangerRender(getSelectProps?: () => SizeChangerSelectProps | undefined): SizeChangerRender {
  return info => createNode(SizeSelect, () => {
    const {
      class: selectClass,
      className: selectClassName,
      options: overrideOptions,
      onChange,
      ...restProps
    } = getSelectProps?.() ?? {}
    const mergedOptions = overrideOptions ?? info.options ?? []

    return {
      ...restProps,
      'class': [info.className, selectClass, selectClassName],
      'disabled': info.disabled,
      'aria-label': info['aria-label'],
      'size': info.size ?? mergedOptions[0]?.value,
      'options': mergedOptions,
      'onSelect': (value: string, event: Event) => {
        info.onSizeChange?.(value)
        onChange?.(value, event)
      },
    }
  })
}
