import type { StarProps } from './interface'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'

/**
 * Renders the character for `<component :is>`, which a star shows twice. A template asks
 * for the first one, then for the second one. Vapor uses `useCharacter.vapor.ts` in its place.
 */
export default function useCharacter(props: StarProps) {
  const renderNode = useRenderNode()
  let characterNode: any

  return (position: 'first' | 'second') => {
    if (position === 'first') {
      const { disabled, prefixCls, character, index, count, value } = props
      characterNode = typeof character === 'function'
        ? (character as any)({ disabled, prefixCls, index, count, value })
        : character
    }
    // Vue clones a vnode that is given to `:is`, or that is mounted already
    return renderNode(characterNode)
  }
}
