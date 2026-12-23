import type { Ref } from 'vue'
import type { CustomizeScrollBody } from '../interface'
import type { VirtualTableProps } from './interface'
import createNode from '@v-c/util/dist/createNode'
import { markRaw, onScopeDispose } from 'vue'
import { EMPTY_DATA, FOLLOWS_DATA } from '../constant'
import BodyGrid from './BodyGrid.vue'

/** `useRenderBody` for Vapor, where the grid follows the data instead of being created again. */
export default function useRenderBody(
  props: VirtualTableProps<any>,
  bodyRef: Ref<any>,
): CustomizeScrollBody<any> {
  const renderBody: CustomizeScrollBody<any> = (_rawData, info) => {
    const setRef = (exposed: any) => {
      bodyRef.value = exposed
      info.ref(exposed)
    }
    const grid = createNode(BodyGrid, () => ({
      data: props.data || EMPTY_DATA,
      onScroll: info.onScroll,
    }))
    setRef(markRaw(grid.exposed))
    onScopeDispose(() => setRef(null))
    return grid
  }
  return Object.assign(renderBody, { [FOLLOWS_DATA]: true })
}
