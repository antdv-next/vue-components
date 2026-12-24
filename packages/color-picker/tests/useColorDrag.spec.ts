import { expect, it, vi } from 'vitest'
import { effectScope, ref } from 'vue'
import useColorDrag from '../src/hooks/useColorDrag'
import { defaultColor } from '../src/util'

// react-component/color-picker#314
it('cleans up the drag if the initial change throws', () => {
  const node = document.createElement('div')
  vi.spyOn(node, 'getBoundingClientRect').mockReturnValue(
    { x: 0, y: 0, width: 100, height: 100 } as DOMRect,
  )
  const error = new Error('initial change failed')
  const onDragChange = vi.fn().mockImplementationOnce(() => {
    throw error
  })
  const onDragCancel = vi.fn()
  const onDragChangeComplete = vi.fn()

  const scope = effectScope()
  const [, onDragStart] = scope.run(() => useColorDrag({
    color: () => defaultColor,
    containerRef: ref(node),
    targetRef: ref({ transformDomRef: node }),
    calculate: () => ({ x: 0, y: 0 }),
    onDragChange,
    onDragCancel,
    onDragChangeComplete,
  }))!

  const start = () => onDragStart(new MouseEvent('mousedown'))
  expect(start).toThrow(error)
  expect(onDragCancel).toHaveBeenCalledTimes(1)

  const move = new MouseEvent('mousemove', { cancelable: true })
  document.dispatchEvent(move)
  document.dispatchEvent(new MouseEvent('mouseup'))
  expect(move.defaultPrevented).toBe(false)
  expect(onDragChange).toHaveBeenCalledTimes(1)
  expect(onDragChangeComplete).not.toHaveBeenCalled()

  start()
  document.dispatchEvent(new MouseEvent('mouseup'))
  expect(onDragChangeComplete).toHaveBeenCalledTimes(1)
  scope.stop()
})
