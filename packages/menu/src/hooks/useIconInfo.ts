import type { RenderIconInfo } from '../interface'

/**
 * What a render function of an icon gets: the props of the item, and its state. Vapor uses
 * `useIconInfo.vapor.ts` in its place.
 */
export default function useIconInfo(props: object, state: { [K in keyof RenderIconInfo]: () => RenderIconInfo[K] }): () => RenderIconInfo {
  return () => {
    const info: any = { ...props }
    for (const key in state) {
      info[key] = state[key as keyof RenderIconInfo]!()
    }
    return info
  }
}
