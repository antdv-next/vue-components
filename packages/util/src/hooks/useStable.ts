/**
 * Reads content that belongs to an object which is often another one with the same content,
 * like the label of an item in a list that a parent creates again:
 *
 *     const getLabel = useStable(() => props.item.label)
 *     <component :is="renderNode(getLabel())" />
 *
 * The Virtual DOM patches the content it renders again, so nothing has to be kept for that.
 * Vapor uses `useStable.vapor.ts` in its place.
 */
export default function useStable<T>(getContent: () => T): () => T {
  return getContent
}
