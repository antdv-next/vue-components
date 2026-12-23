import type { DataNode } from '../../src/interface'

export function createNodes(depth: number, count: number, parent = 'node'): DataNode[] {
  return Array.from({ length: count }, (_, index) => {
    const value = `${parent}-${index}`
    return { value, title: value, children: depth > 1 ? createNodes(depth - 1, count, value) : undefined }
  })
}
