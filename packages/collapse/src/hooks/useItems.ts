import type { CSSProperties } from 'vue'
import type {
  CollapsePanelProps,
  CollapseProps,
  ItemType,
  Key,
} from '../interface'
import { clsx } from '@v-c/util'

function mergeSemantic<T>(
  source: Partial<Record<string, T>> | undefined,
  target: Partial<Record<string, T>> | undefined,
  mergeFunc: (sourceValue: T | undefined, targetValue: T | undefined) => T | undefined,
): Partial<Record<string, T>> | undefined {
  if (!source && !target)
    return undefined
  const keys = new Set([
    ...Object.keys(source || {}),
    ...Object.keys(target || {}),
  ])
  const result: Partial<Record<string, T>> = {}
  keys.forEach((key) => {
    const merged = mergeFunc(source?.[key], target?.[key])
    if (merged !== undefined) {
      result[key] = merged
    }
  })
  return result
}

export function mergeSemanticClassNames(
  source: Partial<Record<string, string>> | undefined,
  target: Partial<Record<string, string>> | undefined,
) {
  return mergeSemantic(source, target, (s, t) => clsx(s, t) || undefined)
}

export function mergeSemanticStyles(
  source: Partial<Record<string, CSSProperties>> | undefined,
  target: Partial<Record<string, CSSProperties>> | undefined,
) {
  return mergeSemantic(source, target, (s, t) => {
    if (!s && !t)
      return undefined
    return { ...s, ...t }
  })
}

export type PanelsProps = Pick<
  CollapsePanelProps,
  | 'prefixCls'
  | 'onItemClick'
  | 'openMotion'
  | 'expandIcon'
  | 'classNames'
  | 'styles'
>
& Pick<CollapseProps, 'accordion' | 'collapsible' | 'destroyOnHidden'>

export interface PanelItem {
  key: string
  /** A function even for a `Ref`: one in `v-for` would collect an array. */
  ref?: (el: any) => void
  props: Record<string, any>
}

function getItemRef(ref: any): PanelItem['ref'] {
  if (!ref || typeof ref === 'function')
    return ref || undefined
  return (el) => {
    ref.value = el
  }
}

/** Without `isActive`: Vapor would build every panel again when one is toggled. */
export function convertItemsToPanels(items: ItemType[], props: PanelsProps): PanelItem[] {
  const {
    prefixCls,
    accordion,
    collapsible,
    onItemClick,
    openMotion,
    expandIcon,
    destroyOnHidden,
    classNames: collapseClassNames,
    styles: collapseStyles,
  } = props

  return items.map((item, index) => {
    const {
      label,
      key: rawKey,
      ref,
      collapsible: rawCollapsible,
      onItemClick: rawOnItemClick,
      destroyOnHidden: rawDestroyOnHidden,
      ...restProps
    } = item

    const key = String(rawKey ?? index)
    const mergeCollapsible = rawCollapsible ?? collapsible
    const mergedDestroyOnHidden = rawDestroyOnHidden ?? destroyOnHidden

    const handleItemClick = (value: Key) => {
      if (mergeCollapsible === 'disabled')
        return

      onItemClick?.(value)
      rawOnItemClick?.(value)
    }

    return {
      key,
      ref: getItemRef(ref),
      props: {
        ...restProps,
        classNames: mergeSemanticClassNames(collapseClassNames, restProps.classNames),
        styles: mergeSemanticStyles(collapseStyles, restProps.styles),
        prefixCls,
        panelKey: key,
        accordion,
        openMotion,
        expandIcon,
        header: label,
        destroyOnHidden: mergedDestroyOnHidden,
        collapsible: mergeCollapsible,
        onItemClick: handleItemClick,
      },
    }
  })
}
