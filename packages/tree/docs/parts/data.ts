export interface DemoNode {
  key: string
  title: string
  children?: DemoNode[]
  isLeaf?: boolean
}

export function createNodes(depth: number, width: number, prefix = 'node'): DemoNode[] {
  return Array.from({ length: width }, (_, index) => {
    const key = `${prefix}-${index}`
    return {
      key,
      title: key,
      ...depth > 1 && { children: createNodes(depth - 1, width, key) },
    }
  })
}
