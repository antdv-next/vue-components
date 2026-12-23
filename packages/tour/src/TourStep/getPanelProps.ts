import type { DefaultPanelProps } from '../interface'
import { toRaw } from 'vue'

/** What `renderPanel` gets: also what a step has besides the known props. Vapor uses `getPanelProps.vapor.ts`. */
export default function getPanelProps(props: Record<string, any>, attrs: Record<string, any>): DefaultPanelProps {
  // Any change of a prop renders the step again, so there is no need to track each of them
  return { ...toRaw(props), ...attrs } as DefaultPanelProps
}
