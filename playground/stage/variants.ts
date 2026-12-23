/** Sent to the shell once a story is mounted, or failed to. */
export interface StageMessage {
  type: 'v-c:stage'
  variants: string[]
  /** Why the demo, or a part of it, does not show. */
  notice?: string
  error?: string
}

const params = new URLSearchParams(location.search)

export const storyId = params.get('story') ?? ''
export const activeVariant = Number(params.get('variant') ?? 0)

/** Titles of the variants of the story, in template order. */
const titles: string[] = []

export function registerVariant(title: string) {
  return titles.push(title) - 1
}

let notice: string | undefined

export function reportNotice(text: string) {
  if (notice)
    return
  notice = text
  report()
}

/** `h()` and TSX create vnodes. Vue only warns about it and leaves that part empty. */
export function reportWarning(message: string) {
  if (message.includes('setup() returned non-block value'))
    reportNotice('这个演示用了 TSX 或 h()，对应的部分在 vapor 里不会显示，不是组件的问题。请改用 SFC 编写。')
}

export function report(error?: unknown) {
  if (error)
    console.error(error)
  const message: StageMessage = {
    type: 'v-c:stage',
    variants: [...titles],
    notice,
    error: error ? String(error) : undefined,
  }
  parent.postMessage(message, location.origin)
}
