import type { VNode } from 'vue'
import type { BaseOptionType, DefaultOptionType } from '../interface'
import { filterEmpty } from '@v-c/util/dist/props-util'
import { getNodeChildren, getNodeProps } from '@v-c/util/dist/vnode'
import { isVNode, Text, toRaw } from 'vue'

const BOOLEAN_PROPS = ['disabled']

function convertNodeToOption<OptionType extends BaseOptionType = DefaultOptionType>(
  node: VNode,
): OptionType {
  const { key } = node as any

  const { value, label, ...restProps } = getNodeProps(node, BOOLEAN_PROPS) as any

  const finalChildren = getNodeChildren(node)

  // 使用 label > props.children > children 作为 label
  const finalLabel = label ?? restProps.children ?? finalChildren

  return {
    key,
    value: value !== undefined ? value : key,
    label: finalLabel,
    ...restProps,
  } as OptionType
}

export function convertChildrenToData<OptionType extends BaseOptionType = DefaultOptionType>(
  nodes: VNode[],
  optionOnly: boolean = false,
): OptionType[] {
  return toRaw(nodes)
    .map((node: VNode, index: number): OptionType | null => {
      if (!isVNode(node) || !node.type || node.type === Text) {
        return null
      }

      const {
        type,
        key,
      } = node as VNode & { type: { isSelectOptGroup?: boolean } }

      const isSelectOptGroup = (type as any)?.isSelectOptGroup

      if (optionOnly || !isSelectOptGroup) {
        return convertNodeToOption<OptionType>(node)
      }

      const { children, ...restProps } = getNodeProps(node, BOOLEAN_PROPS) as any

      return {
        key: `__VC_SELECT_GRP__${key === null ? index : String(key)}__`,
        label: key,
        ...restProps,
        options: convertChildrenToData(filterEmpty(children ?? getNodeChildren(node) ?? [])),
      } as OptionType
    })
    .filter((data): data is OptionType => data !== null)
}
