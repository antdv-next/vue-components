import type { Ref } from 'vue'
import type { CustomizeScrollBody } from '../interface'
import type { VirtualTableProps } from './interface'
import { h } from 'vue'
import BodyGrid from './BodyGrid.vue'

/** `components.body` of a virtual table. Vapor uses `useRenderBody.vapor.ts` in its place. */
export default function useRenderBody(
  _props: VirtualTableProps<any>,
  bodyRef: Ref<any>,
): CustomizeScrollBody<any> {
  return (rawData, info) => h(BodyGrid as any, {
    ref: (el: any) => {
      bodyRef.value = el
      info.ref(el)
    },
    data: rawData,
    onScroll: info.onScroll,
  })
}
