/** Sent to the shell once a story is mounted, or failed to. */
export interface StageMessage {
  type: 'v-c:stage'
  variants: string[]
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

export function report(error?: unknown) {
  if (error)
    console.error(error)
  const message: StageMessage = {
    type: 'v-c:stage',
    variants: [...titles],
    error: error ? String(error) : undefined,
  }
  parent.postMessage(message, location.origin)
}
