import type { TransitionProps } from 'vue'

function collapse(el: Element) {
  const { style } = el as HTMLElement
  style.height = '0'
  style.opacity = '0'
}

function clear(el: Element) {
  const { style } = el as HTMLElement
  style.height = ''
  style.opacity = ''
}

/** Animates to and from `height: auto`. */
const motion: TransitionProps = {
  name: 'vc-collapse',
  onBeforeEnter: collapse,
  onEnter: (el) => {
    const { style } = el as HTMLElement
    style.height = `${el.scrollHeight}px`
    style.opacity = '1'
  },
  onAfterEnter: clear,
  onBeforeLeave: (el) => {
    const { style } = el as HTMLElement
    style.height = `${(el as HTMLElement).offsetHeight}px`
    style.opacity = '1'
  },
  onLeave: (el) => {
    // The height above has to be there before it can change
    // eslint-disable-next-line ts/no-unused-expressions
    el.scrollHeight
    collapse(el)
  },
  onAfterLeave: clear,
}

export default motion
