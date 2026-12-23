import type { ExtraRenderInfo } from '@v-c/virtual-list'
import type { CSSProperties, Ref } from 'vue'
import type { Group } from '../interface'
import createNode from '@v-c/util/dist/createNode'
import { computed } from 'vue'
import StickyGroupHeader from './StickyGroupHeader.vue'

// ============================== Params ==============================
/** With getters for whatever may change. */
export interface StickyHeaderParams {
  enabled: boolean
  group: Group | undefined
  groupKeys: any[]
  groupKeyToItems: Map<any, any[]>
  prefixCls: string
  listRef: Ref
  scrollWidth?: number
  headerClassName?: string
  headerStyle?: CSSProperties
}

export default function useStickyGroupHeader(params: StickyHeaderParams) {
  // Computed, or Vapor would make another header for other groups
  const hasHeader = computed(() => !!(params.enabled && params.group && params.groupKeys.length))

  const extraRender = (info: ExtraRenderInfo) => {
    if (!hasHeader.value || !info.virtual || !params.listRef.value?.nativeElement) {
      return null
    }

    return createNode(StickyGroupHeader, () => ({ info, params }))
  }

  return extraRender
}
