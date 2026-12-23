import type { CSSMotionProps } from '@v-c/util/dist/utils/transition'
import './motion.less'

function setHeight(getHeight: (el: HTMLElement) => string) {
  return (el: Element) => {
    (el as HTMLElement).style.height = getHeight(el as HTMLElement)
  }
}

export const motion: CSSMotionProps = {
  name: 'tree-motion',
  onBeforeEnter: setHeight(() => '0px'),
  onEnter: setHeight(el => `${el.scrollHeight}px`),
  onAfterEnter: setHeight(() => ''),
  onBeforeLeave: setHeight(el => `${el.offsetHeight}px`),
  onLeave: (el) => {
    // Reads the layout, for the transition to start from the full height
    void (el as HTMLElement).offsetHeight
    setHeight(() => '0px')(el)
  },
}
