import { nextTick } from 'vue'

export const getStars = (root: Element) => Array.from(root.querySelectorAll<HTMLElement>('.vc-rate-star'))

/** What the stars show, from `0` to `1`, and `*` for the focused one. */
export function getLevels(root: Element) {
  return getStars(root).map(({ classList }) => {
    const level = ['zero', 'half', 'full'].filter(name => classList.contains(`vc-rate-star-${name}`)).join()
    const text = ({ zero: '0', half: '.5', full: '1' } as Record<string, string>)[level] ?? ''
    return text + (classList.contains('vc-rate-star-focused') ? '*' : '')
  }).join(' ')
}

/** Every star is 20px wide, one after the other. */
export function mockLayout(root: Element, direction: 'ltr' | 'rtl' = 'ltr') {
  getStars(root).forEach((star, index, { length }) => {
    const left = 20 * (direction === 'rtl' ? length - 1 - index : index)
    star.getBoundingClientRect = () => ({ left, top: 0, width: 20, height: 20 }) as DOMRect
    Object.defineProperty(star, 'clientWidth', { value: 20, configurable: true })
  })
}

export async function fireMouse(type: string, target: Element, pageX = 0) {
  const event = new MouseEvent(type, { bubbles: type !== 'mouseleave', cancelable: true, clientX: pageX })
  Object.defineProperty(event, 'pageX', { value: pageX })
  target.dispatchEvent(event)
  await nextTick()
  return event
}

export async function fireKey(target: Element, keyCode: number) {
  const event = new KeyboardEvent('keydown', { keyCode, bubbles: true, cancelable: true } as KeyboardEventInit)
  target.dispatchEvent(event)
  await nextTick()
  return event
}
