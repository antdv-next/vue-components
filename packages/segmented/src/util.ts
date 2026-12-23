import type { ItemRender, SegmentedLabeledOption, SegmentedOptions } from './interface'

/** The default `itemRender`. Known by identity, so that items do not go through a render function. */
export const originRender: ItemRender = node => node

function getValidTitle(option: SegmentedLabeledOption) {
  if (typeof option.title !== 'undefined') {
    return option.title
  }

  // read `label` when title is `undefined`
  if (typeof option.label !== 'object') {
    return option.label?.toString()
  }
}

export function normalizeOptions(options: SegmentedOptions): SegmentedLabeledOption[] {
  return options.map((option) => {
    if (typeof option === 'object' && option !== null) {
      const validTitle = getValidTitle(option)
      return {
        ...option,
        title: validTitle,
      }
    }
    return {
      label: option?.toString(),
      title: option?.toString(),
      value: option,
    }
  })
}
