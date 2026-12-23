import type { ExtraRenderInfo } from '@v-c/virtual-list'
import type { SpanLine } from './findSpanLines'
import { h } from 'vue'
import BodyLine from './BodyLine.vue'

/** The rows with a `rowSpan`, for `extraRender`. Vapor uses `renderSpanLines.vapor.ts` in its place. */
export default function renderSpanLines(info: ExtraRenderInfo, getSpanLines: (info: ExtraRenderInfo) => SpanLine[]): any {
  const lines = getSpanLines(info)
  return lines.length ? lines.map(line => h(BodyLine as any, { ...line, key: line.index, extra: true })) : null
}
