import type { RenderIconInfo } from '../interface'

/** `useIconInfo` for Vapor. With getters, so that a change only creates an icon again that reads it. */
export default function useIconInfo(props: object, state: { [K in keyof RenderIconInfo]: () => RenderIconInfo[K] }): () => RenderIconInfo {
  let info: RenderIconInfo | undefined
  return () => {
    if (!info) {
      info = {}
      for (const key of Object.keys({ ...props, ...state })) {
        Object.defineProperty(info, key, {
          enumerable: true,
          get: (state as any)[key] ?? (() => (props as any)[key]),
        })
      }
    }
    return info
  }
}
