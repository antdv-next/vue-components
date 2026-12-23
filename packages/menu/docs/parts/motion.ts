import type { MenuProps } from '../../src'

function setHeight(height: (el: HTMLElement) => string) {
  return (el: Element) => {
    (el as HTMLElement).style.height = height(el as HTMLElement)
  }
}

const collapse = setHeight(() => '0px')
const expand = setHeight(el => `${el.scrollHeight}px`)
const clear = setHeight(() => '')

const motions: MenuProps['defaultMotions'] = {
  horizontal: { name: 'vc-menu-open-slide-up' },
  other: { name: 'vc-menu-open-zoom' },
  inline: {
    name: 'vc-menu-collapse',
    onBeforeEnter: collapse,
    onEnter: expand,
    onAfterEnter: clear,
    onBeforeLeave: expand,
    onLeave: (el) => {
      // The height above has to be there before it can change
      // eslint-disable-next-line ts/no-unused-expressions
      el.scrollHeight
      collapse(el)
    },
    onAfterLeave: clear,
  },
}

export default motions
