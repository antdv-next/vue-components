import type { DefaultPanelProps } from '../interface'

/** Read one by one, or any change would create the nodes of the panel again. */
export default function getPanelProps(props: Record<string, any>, attrs: Record<string, any>): DefaultPanelProps {
  const result = {} as DefaultPanelProps
  for (const source of [props, attrs]) {
    for (const key of Object.keys(source))
      Object.defineProperty(result, key, { configurable: true, enumerable: true, get: () => source[key] })
  }
  return result
}
