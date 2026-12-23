import type { ExtraRenderInfo } from '@v-c/virtual-list'
import type { SpanLine } from './findSpanLines'
import createNode from '@v-c/util/dist/createNode'
import SpanLines from './SpanLines.vue'

/** `renderSpanLines` for Vapor: one component that follows the scroll, so that its rows stay. */
export default function renderSpanLines(info: ExtraRenderInfo, getSpanLines: (info: ExtraRenderInfo) => SpanLine[]): any {
  return createNode(SpanLines, () => ({ getLines: () => getSpanLines(info) }))
}
