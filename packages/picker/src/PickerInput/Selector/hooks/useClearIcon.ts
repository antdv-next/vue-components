import type { AllowClearConfig } from '@v-c/util'
import type { RenderableNode } from '../../../interface'
import { isVueRenderable, warning } from '@v-c/util'

/**
 * Used for `useFilledProps` since it already in the computed.
 * There is none if it is the default one, which `ClearIcon` renders.
 */
export function fillClearIcon(
  config: AllowClearConfig,
  clearIcon?: RenderableNode,
): RenderableNode {
  if (process.env.NODE_ENV !== 'production' && isVueRenderable(clearIcon)) {
    warning(false, '`clearIcon` will be removed in future. Please use `allowClear` instead.')
  }

  return isVueRenderable(config.clearIcon) ? config.clearIcon : clearIcon
}
