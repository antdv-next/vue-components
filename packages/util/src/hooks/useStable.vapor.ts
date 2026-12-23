import { computed } from 'vue'

/** `useStable` for Vapor, where content that is rendered again is mounted again. */
export default function useStable<T>(getContent: () => T): () => T {
  const content = computed(getContent)
  return () => content.value
}
