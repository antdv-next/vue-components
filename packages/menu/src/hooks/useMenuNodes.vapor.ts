import type { ShallowRef, Slots } from 'vue'
import type { ItemType, MenuProps } from '../interface'
import type { KeyRecords } from './useKeyRecords'
import type { MenuNodes, MenuNodesOptions } from './useMenuNodes'
import warning from '@v-c/util/dist/warning'
import { computed, onMounted, shallowRef, watch } from 'vue'
import { useItemsContextProvider } from '../context/ItemsContext'
import ItemNode from '../ItemNode.vue'
import { getItemNodes } from '../utils/itemUtil'

/** The keys with their path, in the order of the elements. Groups are not part of a path. */
function getKeyPaths(items: ItemType[], parentPath: string[] = []): string[][] {
  return getItemNodes(items).flatMap(({ key, props: item }) => {
    if (item.type === 'divider')
      return []
    if (item.type === 'group')
      return getKeyPaths(item.children, parentPath)
    const keyPath = [...parentPath, key]
    return [keyPath, ...item.children ? getKeyPaths(item.children, keyPath) : []]
  })
}

/**
 * `useMenuNodes` for Vapor. `items` are rendered from the data, and need no hidden copy to
 * know their keys. Child elements are rendered as they are: nothing can wrap or measure them.
 */
export default function useMenuNodes(props: MenuProps, slots: Slots, records: KeyRecords, options: MenuNodesOptions): MenuNodes {
  const { registerPath, unregisterPath } = records

  useItemsContextProvider(props)

  watch(
    () => getKeyPaths(props.items ?? []),
    (keyPaths, _, onCleanup) => {
      keyPaths.forEach(keyPath => registerPath(keyPath[keyPath.length - 1], keyPath))
      onCleanup(() => {
        keyPaths.forEach(keyPath => unregisterPath(keyPath[keyPath.length - 1], keyPath))
      })
    },
    { immediate: true },
  )

  // Child elements tell their keys. Not from the records, as these are written while rendering.
  // With their count: when an item moves, its new place can register first.
  const childKeys = new Map<string, number>()
  const firstChildKey: ShallowRef<string | undefined> = shallowRef()
  const updateFirstChildKey = () => {
    firstChildKey.value = childKeys.keys().next().value
  }

  const itemNodes = computed(() => getItemNodes(props.items ?? []))
  const childList = computed<any[]>(() => {
    if (props.items)
      return itemNodes.value
    return firstChildKey.value === undefined ? [] : [{ key: firstChildKey.value, props: {} }]
  })

  if (process.env.NODE_ENV !== 'production') {
    onMounted(() => {
      warning(
        !!props.items || !slots.default || options.isOverflowed(0) === undefined,
        'Vapor cannot move the child elements of a horizontal Menu into a popup when they do not fit. Use `items` or `disabledOverflow` instead.',
      )
    })
  }

  return {
    childList,
    getData: () => itemNodes.value,
    itemKey: 'key',
    hasChildren: () => !props.items && !!slots.default,
    ItemNode,
    registerChildPath: (key: string, keyPath: string[]) => {
      registerPath(key, keyPath)
      childKeys.set(key, (childKeys.get(key) ?? 0) + 1)
      updateFirstChildKey()
    },
    unregisterChildPath: (key: string, keyPath: string[]) => {
      unregisterPath(key, keyPath)
      const count = childKeys.get(key)! - 1
      if (count)
        childKeys.set(key, count)
      else
        childKeys.delete(key)
      updateFirstChildKey()
    },
  }
}
