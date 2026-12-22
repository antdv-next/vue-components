import type { Ref } from 'vue'
import type { DataNode, FieldNames } from '../interface'
import type { TreeSelectProps } from '../TreeSelect'
import { computed } from 'vue'
import { fillLegacyProps } from '../utils/legacyUtil'

export default function useFilterTreeData(
  treeData: Ref<DataNode[]>,
  searchValue: Ref<string>,
  options: {
    fieldNames: Ref<FieldNames>
    treeNodeFilterProp: Ref<string>
    filterTreeNode: Ref<TreeSelectProps['filterTreeNode']>
  },
): Ref<DataNode[]> {
  return computed(() => {
    const { children: fieldChildren } = options.fieldNames.value
    const mergedSearchValue = searchValue.value

    if (!mergedSearchValue || options.filterTreeNode.value === false) {
      return treeData.value
    }

    const customFilter = options.filterTreeNode.value
    const filterProp = options.treeNodeFilterProp.value
    const upperSearchValue = String(mergedSearchValue).toUpperCase()

    const isNodeMatch = typeof customFilter === 'function'
      ? (node: DataNode) => customFilter(mergedSearchValue, fillLegacyProps(node))
      : (node: DataNode) => String(node[filterProp]).toUpperCase().includes(upperSearchValue)

    const filterTreeNodes = (nodes: DataNode[], keepAll = false): DataNode[] =>
      nodes.reduce<DataNode[]>((filtered, node) => {
        const children = (node as any)[fieldChildren as any] as DataNode[] | undefined
        const isMatch = keepAll || isNodeMatch(node)
        const filteredChildren = filterTreeNodes(children || [], isMatch)

        if (isMatch || filteredChildren.length) {
          filtered.push({
            ...node,
            isLeaf: undefined,
            [fieldChildren as any]: filteredChildren,
          })
        }
        return filtered
      }, [])

    return filterTreeNodes(treeData.value)
  })
}
