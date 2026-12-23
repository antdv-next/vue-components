import type { CSSMotionProps } from '@v-c/util/dist/utils/transition'

type MenuMode = 'horizontal' | 'vertical' | 'inline'

const horizontalMotion: CSSMotionProps = {
  name: 'vc-menu-open-slide-up',
  appear: true,
  css: true,
}

const verticalMotion: CSSMotionProps = {
  name: 'vc-menu-open-zoom',
  appear: true,
  css: true,
}

function collapseNode(el: Element) {
  const _el = el as HTMLElement
  _el.style.height = '0px'
}

function expandNode(el: Element) {
  const _el = el as HTMLElement
  _el.style.height = `${_el.scrollHeight}px`
}

function clearNode(el: Element) {
  const _el = el as HTMLElement
  _el.style.height = ''
}

export const inlineMotion: CSSMotionProps = {
  name: 'vc-menu-collapse',
  appear: true,
  css: true,
  onBeforeAppear: collapseNode,
  onAppear: expandNode,
  onAfterAppear: clearNode,
  onAfterEnter: clearNode,
  onBeforeEnter: collapseNode,
  onEnter: expandNode,
  onBeforeLeave: expandNode,
  onLeave: collapseNode,
  onAfterLeave: clearNode,
}

export const motionMap: Partial<Record<MenuMode | 'other', CSSMotionProps>> = {
  horizontal: horizontalMotion,
  inline: inlineMotion,
  vertical: verticalMotion,
}
