import type { BuildInPlacements } from '../src/interface.ts'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { effectScope, nextTick, ref, shallowRef, watch } from 'vue'
import useAlign from '../src/hooks/useAlign.ts'

interface RectOptions {
  x?: number
  y?: number
  width: number
  height: number
  rectWidth?: number
  rectHeight?: number
  rectX?: number
  rectY?: number
  offsetWidthValue?: number
  offsetHeightValue?: number
}

const viewport = {
  width: 200,
  height: 200,
}

function installViewportAccessors() {
  const docEl = document.documentElement as any
  Object.defineProperty(docEl, 'clientWidth', {
    configurable: true,
    get: () => viewport.width,
  })
  Object.defineProperty(docEl, 'clientHeight', {
    configurable: true,
    get: () => viewport.height,
  })
  Object.defineProperty(docEl, 'scrollWidth', {
    configurable: true,
    get: () => viewport.width,
  })
  Object.defineProperty(docEl, 'scrollHeight', {
    configurable: true,
    get: () => viewport.height,
  })
  Object.defineProperty(docEl, 'scrollLeft', {
    configurable: true,
    get: () => 0,
  })
  Object.defineProperty(docEl, 'scrollTop', {
    configurable: true,
    get: () => 0,
  })
}

function cleanupViewportAccessors() {
  const docEl = document.documentElement as any
  delete docEl.clientWidth
  delete docEl.clientHeight
  delete docEl.scrollWidth
  delete docEl.scrollHeight
  delete docEl.scrollLeft
  delete docEl.scrollTop
}

function createComputedStyle(overrides: Partial<CSSStyleDeclaration> = {}) {
  return {
    position: 'absolute',
    height: '30px',
    width: '80px',
    transformOrigin: '50% 50% 0px',
    overflow: 'visible',
    overflowX: 'visible',
    overflowY: 'visible',
    overflowClipMargin: '0px',
    borderTopWidth: '0px',
    borderBottomWidth: '0px',
    borderLeftWidth: '0px',
    borderRightWidth: '0px',
    ...overrides,
  } as CSSStyleDeclaration
}

function setMockComputedStyle(element: Element, overrides?: Partial<CSSStyleDeclaration>) {
  ;(element as any).__vcComputedStyle = createComputedStyle(overrides || {})
}

function createRectElement(opts: RectOptions) {
  const {
    width,
    height,
    rectWidth,
    rectHeight,
    rectX,
    rectY,
    offsetWidthValue,
    offsetHeightValue,
  } = opts
  let { x = 0, y = 0 } = opts
  const element = document.createElement('div')
  element.style.position = 'absolute'
  element.style.left = `${x}px`
  element.style.top = `${y}px`

  Object.defineProperty(element, 'getBoundingClientRect', {
    configurable: true,
    value: () => new DOMRect(
      rectX ?? x,
      rectY ?? y,
      rectWidth ?? width,
      rectHeight ?? height,
    ),
  })
  Object.defineProperty(element, 'offsetWidth', {
    configurable: true,
    get: () => offsetWidthValue ?? width,
  })
  Object.defineProperty(element, 'offsetHeight', {
    configurable: true,
    get: () => offsetHeightValue ?? height,
  })
  Object.defineProperty(element, 'offsetLeft', {
    configurable: true,
    get: () => x,
  })
  Object.defineProperty(element, 'offsetTop', {
    configurable: true,
    get: () => y,
  })

  return { element, updateX: (nextX: number) => (x = nextX) }
}

async function runAlign(triggerAlign: VoidFunction) {
  triggerAlign()
  await Promise.resolve()
  await vi.runAllTimersAsync()
  await nextTick()
}

describe('useAlign', () => {
  let scope: ReturnType<typeof effectScope> | null = null
  let getComputedStyleSpy: ReturnType<typeof vi.spyOn>
  let rafSpy: ReturnType<typeof vi.spyOn>
  let cafSpy: ReturnType<typeof vi.spyOn>

  beforeEach(() => {
    vi.useFakeTimers()
    viewport.width = 200
    viewport.height = 200
    installViewportAccessors()

    getComputedStyleSpy = vi
      .spyOn(window, 'getComputedStyle')
      .mockImplementation((node: Element) => {
        return (
          ((node as any).__vcComputedStyle as CSSStyleDeclaration)
          || createComputedStyle()
        )
      })

    rafSpy = vi
      .spyOn(window, 'requestAnimationFrame')
      .mockImplementation(cb => setTimeout(cb, 16) as any)
    cafSpy = vi
      .spyOn(window, 'cancelAnimationFrame')
      .mockImplementation(id => clearTimeout(id as any))
  })

  afterEach(() => {
    scope?.stop()
    scope = null
    getComputedStyleSpy.mockRestore()
    rafSpy.mockRestore()
    cafSpy.mockRestore()
    cleanupViewportAccessors()
    document.body.innerHTML = ''
    vi.useRealTimers()
  })

  it('restores preferred placement once space becomes available again', async () => {
    const placements: BuildInPlacements = {
      right: {
        points: ['cl', 'cr'],
        offset: [4, 0],
        targetOffset: [0, 0],
        overflow: { adjustX: 1, shiftY: true },
        htmlRegion: 'visibleFirst',
      },
      left: {
        points: ['cr', 'cl'],
        offset: [-4, 0],
        targetOffset: [0, 0],
        overflow: { adjustX: 1, shiftY: true },
        htmlRegion: 'visibleFirst',
      },
    }

    const { element: target } = createRectElement({
      x: 160,
      y: 0,
      width: 30,
      height: 30,
    })
    const { element: popup, updateX: updatePopupX } = createRectElement({
      x: 0,
      y: 0,
      width: 80,
      height: 30,
    })
    document.body.appendChild(target)
    document.body.appendChild(popup)

    const open = ref(true)
    const targetRef = shallowRef(target)
    const popupRef = shallowRef(popup)
    const placement = ref('right')
    const builtinPlacements = ref(placements)

    scope = effectScope()
    let alignInfo: ReturnType<typeof useAlign>[9]
    let offsetXRef!: ReturnType<typeof useAlign>[1]
    let triggerAlign: VoidFunction

    scope.run(() => {
      const result = useAlign(
        open,
        popupRef,
        targetRef,
        placement,
        builtinPlacements,
        ref(),
        undefined,
        ref(false),
      )
      alignInfo = result[9]
      offsetXRef = result[1]
      triggerAlign = result[10]
    })

    await nextTick()
    await runAlign(triggerAlign)

    expect(alignInfo.value.points?.[0]).toBe('cr')

    updatePopupX(offsetXRef.value)

    viewport.width = 600
    await runAlign(triggerAlign)

    expect(alignInfo.value.points?.[0]).toBe('cl')
  })

  it('ignores popup scale transforms when computing offsets', async () => {
    const placements: BuildInPlacements = {
      right: {
        points: ['tl', 'tr'],
        offset: [0, 0],
        targetOffset: [0, 0],
        overflow: {},
      },
    }

    const { element: target } = createRectElement({
      x: 100,
      y: 0,
      width: 20,
      height: 20,
    })
    setMockComputedStyle(target, { width: '20px', height: '20px' })

    const popupWidth = 80
    const popupHeight = 40
    const scale = 0.8
    const deltaX = (1 - scale) * (popupWidth / 2)
    const deltaY = (1 - scale) * (popupHeight / 2)
    const { element: popup } = createRectElement({
      x: 0,
      y: 0,
      width: popupWidth,
      height: popupHeight,
      rectWidth: popupWidth * scale,
      rectHeight: popupHeight * scale,
      rectX: deltaX,
      rectY: deltaY,
    })
    setMockComputedStyle(popup, {
      width: `${popupWidth}px`,
      height: `${popupHeight}px`,
      transform: `matrix(${scale}, 0, 0, ${scale}, 0, 0)`,
      // computed style resolves percentages to px: center of 80x40
      transformOrigin: `${popupWidth / 2}px ${popupHeight / 2}px`,
    })

    document.body.appendChild(target)
    document.body.appendChild(popup)

    const open = ref(true)
    const targetRef = shallowRef(target)
    const popupRef = shallowRef(popup)
    const placement = ref('right')
    const builtinPlacements = ref(placements)

    scope = effectScope()
    let offsetXRef!: ReturnType<typeof useAlign>[1]
    let scaleXRef!: ReturnType<typeof useAlign>[7]
    let triggerAlign!: VoidFunction

    scope.run(() => {
      const result = useAlign(
        open,
        popupRef,
        targetRef,
        placement,
        builtinPlacements,
        ref(),
        undefined,
        ref(false),
      )
      offsetXRef = result[1]
      scaleXRef = result[7]
      triggerAlign = result[10]
    })

    await nextTick()
    await runAlign(triggerAlign)

    // The popup's own transform is factored out — no ancestor scale remains
    expect(scaleXRef.value).toBeCloseTo(1, 3)
    expect(offsetXRef.value).toBeCloseTo(target.getBoundingClientRect().right, 3)
  })

  it('suppresses popup transitions while measuring so the rect is not stale', async () => {
    // A page-wide `prefers-reduced-motion` reset
    // (`* { transition-duration: .01ms !important }`) gives the popup a left/top
    // transition it never declared, because `transition-property` defaults to
    // `all`. Align parks the popup at 0/0 and measures in the same task, so a
    // live transition makes getBoundingClientRect report the previous position
    // and the popup walks off-screen. Measurement must therefore run with
    // transitions disabled, at `important` priority to outrank such a reset.
    const placements: BuildInPlacements = {
      bottomLeft: {
        points: ['tl', 'bl'],
        offset: [0, 0],
        targetOffset: [0, 0],
        overflow: {},
      },
    }

    const { element: target } = createRectElement({ x: 20, y: 40, width: 60, height: 20 })
    const { element: popup } = createRectElement({ x: 0, y: 0, width: 80, height: 30 })

    const seenWhileMeasuring: { value: string, priority: string }[] = []
    const rect = popup.getBoundingClientRect.bind(popup)
    Object.defineProperty(popup, 'getBoundingClientRect', {
      configurable: true,
      value: () => {
        seenWhileMeasuring.push({
          value: popup.style.getPropertyValue('transition-property'),
          priority: popup.style.getPropertyPriority('transition-property'),
        })
        return rect()
      },
    })

    document.body.appendChild(target)
    document.body.appendChild(popup)

    scope = effectScope()
    let triggerAlign!: VoidFunction
    scope.run(() => {
      triggerAlign = useAlign(
        ref(true),
        shallowRef(popup),
        shallowRef(target),
        ref('bottomLeft'),
        ref(placements),
        ref(),
        undefined,
        ref(false),
      )[10]
    })

    await nextTick()
    await runAlign(triggerAlign)

    expect(seenWhileMeasuring.length).toBeGreaterThan(0)
    for (const seen of seenWhileMeasuring) {
      expect(seen.value).toBe('none')
      expect(seen.priority).toBe('important')
    }
    // and the popup is handed back without a leftover override
    expect(popup.style.getPropertyValue('transition-property')).toBe('')
  })

  it('keeps transitions off until the aligned inset is committed and flushed', async () => {
    // Measuring leaves the parked `right: 0` as the popup's computed style.
    // If transitions come back before the aligned inset is applied and
    // flushed, a page-wide `transition-duration` (reduced-motion reset) makes
    // the first frame transition from `right: 0`, painting a right-aligned
    // popup against the viewport edge.
    const placements: BuildInPlacements = {
      bottomRight: {
        points: ['tr', 'br'],
        offset: [0, 4],
        targetOffset: [0, 0],
        overflow: {},
        dynamicInset: true,
      } as any,
    }

    const { element: target } = createRectElement({ x: 100, y: 40, width: 60, height: 20 })
    const { element: popup } = createRectElement({ x: 0, y: 0, width: 80, height: 30 })
    // A transition the popup declares itself must survive the suppression
    popup.style.setProperty('transition-property', 'opacity')

    const flushes: { right: string, transition: string }[] = []
    const rect = popup.getBoundingClientRect.bind(popup)
    Object.defineProperty(popup, 'getBoundingClientRect', {
      configurable: true,
      value: () => {
        flushes.push({
          right: popup.style.right,
          transition: popup.style.getPropertyValue('transition-property'),
        })
        return rect()
      },
    })

    document.body.appendChild(target)
    document.body.appendChild(popup)

    scope = effectScope()
    let triggerAlign!: VoidFunction
    let offsetRRef!: ReturnType<typeof useAlign>[3]
    const insetWrites: { right: string, transition: string, priority: string }[] = []
    scope.run(() => {
      const result = useAlign(
        ref(true),
        shallowRef(popup),
        shallowRef(target),
        ref('bottomRight'),
        ref(placements),
        ref(),
        undefined,
        ref(false),
      )
      const [ready, , , offsetR] = result
      offsetRRef = offsetR
      triggerAlign = result[10]
      // Stand-in for the Popup render that applies the offsets to the style
      watch([ready, offsetR], ([isReady, right]) => {
        if (!isReady)
          return
        popup.style.left = 'auto'
        popup.style.right = `${right}px`
        insetWrites.push({
          right: popup.style.right,
          transition: popup.style.getPropertyValue('transition-property'),
          priority: popup.style.getPropertyPriority('transition-property'),
        })
      })
    })

    await nextTick()
    await runAlign(triggerAlign)

    const alignedRight = `${offsetRRef.value}px`
    expect(insetWrites.length).toBeGreaterThan(0)
    for (const write of insetWrites) {
      expect(write.transition).toBe('none')
      expect(write.priority).toBe('important')
    }
    // The aligned inset was flushed while transitions were still off …
    expect(flushes).toContainEqual({ right: alignedRight, transition: 'none' })
    // … and the popup's own transition is handed back untouched
    expect(popup.style.getPropertyValue('transition-property')).toBe('opacity')
    expect(popup.style.getPropertyPriority('transition-property')).toBe('')
  })

  it('does not compensate the popup own motion transform (ant-slide-up scaleY)', async () => {
    // Models antdv-next select: ant-slide-up holds `scaleY(0.8)` with
    // transform-origin top at keyframe 0. When stuck motion classes (from an
    // interrupted enter) leave that transform applied at align time, offsets
    // must NOT be divided by 0.8 — the bug placed the dropdown 25% lower
    // (inset 508px -> 635px).
    const placements: BuildInPlacements = {
      bottomLeft: {
        points: ['tl', 'bl'],
        offset: [0, 4],
        targetOffset: [0, 0],
        overflow: {},
      },
    }

    const { element: target } = createRectElement({
      x: 50,
      y: 100,
      width: 120,
      height: 32,
    })
    setMockComputedStyle(target, { width: '120px', height: '32px' })

    const popupWidth = 120
    const popupHeight = 136
    const motionScaleY = 0.8
    const { element: popup } = createRectElement({
      x: 0,
      y: 0,
      width: popupWidth,
      height: popupHeight,
      rectWidth: popupWidth,
      // transform-origin is top: y stays, height shrinks
      rectHeight: popupHeight * motionScaleY,
      rectX: 0,
      rectY: 0,
    })
    setMockComputedStyle(popup, {
      width: `${popupWidth}px`,
      height: `${popupHeight}px`,
      transform: `matrix(1, 0, 0, ${motionScaleY}, 0, 0)`,
      transformOrigin: '0% 0%',
    })

    document.body.appendChild(target)
    document.body.appendChild(popup)

    const open = ref(true)
    const targetRef = shallowRef(target)
    const popupRef = shallowRef(popup)
    const placement = ref('bottomLeft')
    const builtinPlacements = ref(placements)

    scope = effectScope()
    let offsetYRef!: ReturnType<typeof useAlign>[2]
    let scaleYRef!: ReturnType<typeof useAlign>[8]
    let triggerAlign!: VoidFunction

    scope.run(() => {
      const result = useAlign(
        open,
        popupRef,
        targetRef,
        placement,
        builtinPlacements,
        ref(),
        undefined,
        ref(false),
      )
      offsetYRef = result[2]
      scaleYRef = result[8]
      triggerAlign = result[10]
    })

    await nextTick()
    await runAlign(triggerAlign)

    // Self transform factored out: no ancestor scale detected
    expect(scaleYRef.value).toBeCloseTo(1, 3)
    // offsetY = target bottom (132) + offset (4) = 136, NOT 136 / 0.8 = 170
    expect(offsetYRef.value).toBeCloseTo(136, 3)
  })

  it('recovers the layout box when the popup is measured at scale(0)', async () => {
    // antd's `-enter`/`-appear` classes hold `transform: scale(0)` and rely on a
    // `-prepare` class to undo it. If the popup is measured while those are out
    // of sync the rect collapses to 0x0, and the old code bailed at
    // `scaleX === 0`, leaving `ready` false forever — the popup stayed parked at
    // its `-1000vw / -1000vh` start position. A collapsed rect must instead fall
    // back to the layout size from computed style. ResizeObserver cannot rescue
    // this case: a transform does not change the layout box, so it never fires.
    const placements: BuildInPlacements = {
      bottomLeft: {
        points: ['tl', 'bl'],
        offset: [0, 4],
        targetOffset: [0, 0],
        overflow: {},
      },
    }

    const { element: target } = createRectElement({ x: 50, y: 100, width: 120, height: 32 })
    setMockComputedStyle(target, { width: '120px', height: '32px' })

    const popupWidth = 120
    const popupHeight = 100
    // scale(0) collapses the rect onto the transform origin (the box centre)
    const { element: popup } = createRectElement({
      x: 0,
      y: 0,
      width: popupWidth,
      height: popupHeight,
      rectWidth: 0,
      rectHeight: 0,
      rectX: popupWidth / 2,
      rectY: popupHeight / 2,
    })
    setMockComputedStyle(popup, {
      width: `${popupWidth}px`,
      height: `${popupHeight}px`,
      transform: 'matrix(0, 0, 0, 0, 0, 0)',
      transformOrigin: `${popupWidth / 2}px ${popupHeight / 2}px`,
    })

    document.body.appendChild(target)
    document.body.appendChild(popup)

    scope = effectScope()
    let readyRef!: ReturnType<typeof useAlign>[0]
    let offsetXRef!: ReturnType<typeof useAlign>[1]
    let offsetYRef!: ReturnType<typeof useAlign>[2]
    let triggerAlign!: VoidFunction

    scope.run(() => {
      const result = useAlign(
        ref(true),
        shallowRef(popup),
        shallowRef(target),
        ref('bottomLeft'),
        ref(placements),
        ref(),
        undefined,
        ref(false),
      )
      readyRef = result[0]
      offsetXRef = result[1]
      offsetYRef = result[2]
      triggerAlign = result[10]
    })

    await nextTick()
    await runAlign(triggerAlign)

    // Align ran instead of bailing, so the popup leaves its off-screen parking spot
    expect(readyRef.value).toBe(true)
    expect(offsetXRef.value).toBeCloseTo(50, 3)
    // target bottom (132) + offset (4)
    expect(offsetYRef.value).toBeCloseTo(136, 3)
  })

  it('keeps a dynamicInset popup with fractional size on whole pixels', async () => {
    // With `dynamicInset` the popup is placed by `right` / `bottom`. Flooring
    // those on their own leaves the left / top edge of a fractional-size popup
    // (e.g. a 123.4px wide menu) on a sub-pixel, blurring its text.
    const placements: BuildInPlacements = {
      topRight: {
        points: ['br', 'tr'],
        offset: [0, -4],
        targetOffset: [0, 0],
        overflow: {},
        dynamicInset: true,
      } as any,
    }

    const { element: target } = createRectElement({ x: 150, y: 140.3, width: 40, height: 20 })

    const popupWidth = 123.4
    const popupHeight = 30.6
    const popup = document.createElement('div')
    popup.style.position = 'absolute'
    // Measured at `left: 0; top: 0`, and parked at `right: 0; bottom: 0`
    // to record the mirror rect.
    Object.defineProperty(popup, 'getBoundingClientRect', {
      configurable: true,
      value: () => {
        const mirrored = popup.style.right === '0px' || popup.style.right === '0'
        return new DOMRect(
          mirrored ? viewport.width - popupWidth : 0,
          mirrored ? viewport.height - popupHeight : 0,
          popupWidth,
          popupHeight,
        )
      },
    })
    Object.defineProperty(popup, 'offsetWidth', { configurable: true, get: () => Math.round(popupWidth) })
    Object.defineProperty(popup, 'offsetHeight', { configurable: true, get: () => Math.round(popupHeight) })
    setMockComputedStyle(popup, {
      width: `${popupWidth}px`,
      height: `${popupHeight}px`,
    })

    document.body.appendChild(target)
    document.body.appendChild(popup)

    scope = effectScope()
    let result!: ReturnType<typeof useAlign>

    scope.run(() => {
      result = useAlign(
        ref(true),
        shallowRef(popup),
        shallowRef(target),
        ref('topRight'),
        ref(placements),
        ref(),
        undefined,
        ref(false),
      )
    })

    await nextTick()
    await runAlign(result[10])

    const [ready, offsetX, offsetY, offsetR, offsetB] = result
    expect(ready.value).toBe(true)
    // target right (190) - popup width (123.4) = 66.6, floored
    expect(offsetX.value).toBe(66)
    // target top (140.3) - offset (4) - popup height (30.6) = 105.7, floored
    expect(offsetY.value).toBe(105)
    // Placed by right / bottom, the popup lands on the same whole pixels
    expect(viewport.width - offsetR.value - popupWidth).toBeCloseTo(66, 6)
    expect(viewport.height - offsetB.value - popupHeight).toBeCloseTo(105, 6)
  })

  it('does not take an auto width shrunk at the real position for a scale', async () => {
    // An absolute popup without a fixed width shrinks to the room between its
    // `left` and the container edge. Measured at `left: 0` it is 60px wide,
    // while at its real position near the right edge only 50px are left.
    const { element: target } = createRectElement({ x: 150, y: 20, width: 40, height: 20 })

    const naturalWidth = 60
    const popup = document.createElement('div')
    popup.style.position = 'absolute'
    popup.style.left = '150px'
    popup.style.top = '44px'

    const isMirrored = () => popup.style.left === 'auto'
    const getWidth = () => Math.min(
      naturalWidth,
      viewport.width - (isMirrored() ? 0 : Number.parseFloat(popup.style.left)),
    )
    Object.defineProperty(popup, 'getBoundingClientRect', {
      configurable: true,
      value: () => new DOMRect(
        isMirrored() ? viewport.width - getWidth() : Number.parseFloat(popup.style.left),
        isMirrored() ? viewport.height - 30 : Number.parseFloat(popup.style.top),
        getWidth(),
        30,
      ),
    })
    Object.defineProperty(popup, 'offsetWidth', { configurable: true, get: getWidth })
    Object.defineProperty(popup, 'offsetHeight', { configurable: true, get: () => 30 })
    // The real `getComputedStyle` result is live as well
    setMockComputedStyle(popup)
    Object.defineProperty((popup as any).__vcComputedStyle, 'width', {
      get: () => `${getWidth()}px`,
    })

    document.body.appendChild(target)
    document.body.appendChild(popup)

    const placements: BuildInPlacements = {
      bottomLeft: {
        points: ['tl', 'bl'],
        offset: [0, 4],
        overflow: {},
      },
    }

    scope = effectScope()
    let result!: ReturnType<typeof useAlign>
    scope.run(() => {
      result = useAlign(
        ref(true),
        shallowRef(popup),
        shallowRef(target),
        ref('bottomLeft'),
        ref(placements),
        ref(),
        undefined,
        ref(false),
      )
    })

    await nextTick()
    await runAlign(result[10])

    const [ready, offsetX, offsetY, , , arrowX, , scaleX, scaleY] = result
    expect(ready.value).toBe(true)
    expect(scaleX.value).toBe(1)
    expect(scaleY.value).toBe(1)
    expect(offsetX.value).toBe(150)
    expect(offsetY.value).toBe(44)
    expect(arrowX.value).toBe(20)
  })

  it.each([
    // Full size: it grows once it leaves the narrow container
    { targetX: 150, offsetX: -120, offsetY: 0, arrowY: 10 },
    // No room for the full size in view: keep the measured one
    { targetX: 110, offsetX: -60, offsetY: -20, arrowY: 30 },
    // Same results while an enter motion scales or collapses the popup
    { targetX: 150, offsetX: -120, offsetY: 0, arrowY: 10, motion: [1, 0.8] },
    { targetX: 150, offsetX: -120, offsetY: 0, arrowY: 10, motion: [1, 0] },
    { targetX: 150, offsetX: -120, offsetY: 0, arrowY: 10, motion: [0, 1] },
    { targetX: 150, offsetX: -120, offsetY: 0, arrowY: 10, motion: [0, 0] },
    { targetX: 110, offsetX: -60, offsetY: -20, arrowY: 30, motion: [0, 0] },
  ])('keeps a popup that outgrows its narrow container off the target at $targetX, motion $motion', async ({ targetX, offsetX: x, offsetY: y, arrowY, motion }) => {
    // The container is as wide as the target, so the popup wraps to 60x60 at
    // `left: 0` but has room for its natural 120x20 on the left of the target.
    const containerWidth = 40
    const { element: target } = createRectElement({ x: targetX, y: 80, width: containerWidth, height: 20 })

    const popup = document.createElement('div')
    popup.style.position = 'absolute'
    popup.style.left = '-1000vw'
    popup.style.top = '-1000vh'

    const isMirrored = () => popup.style.left === 'auto'
    const getLeft = () => Number.parseFloat(popup.style.left)
    const getWidth = () => Math.max(
      60,
      Math.min(120, containerWidth - (isMirrored() ? 0 : getLeft())),
    )
    const getHeight = () => getWidth() < 120 ? 60 : 20
    Object.defineProperty(popup, 'getBoundingClientRect', {
      configurable: true,
      value: () => new DOMRect(
        targetX + (isMirrored() ? containerWidth - getWidth() : getLeft()),
        80 + (isMirrored() ? 20 - getHeight() : Number.parseFloat(popup.style.top)),
        getWidth() * (motion?.[0] ?? 1),
        getHeight() * (motion?.[1] ?? 1),
      ),
    })
    Object.defineProperty(popup, 'offsetWidth', { configurable: true, get: getWidth })
    Object.defineProperty(popup, 'offsetHeight', { configurable: true, get: getHeight })
    setMockComputedStyle(popup, motion && {
      transform: `matrix(${motion[0]}, 0, 0, ${motion[1]}, 0, 0)`,
      transformOrigin: '0px 0px',
    })
    Object.defineProperties((popup as any).__vcComputedStyle, {
      width: { get: () => `${getWidth()}px` },
      height: { get: () => `${getHeight()}px` },
    })

    document.body.appendChild(target)
    document.body.appendChild(popup)

    scope = effectScope()
    let result!: ReturnType<typeof useAlign>
    scope.run(() => {
      result = useAlign(
        ref(true),
        shallowRef(popup),
        shallowRef(target),
        ref('left'),
        ref<BuildInPlacements>({ left: { points: ['cr', 'cl'], overflow: {} } }),
        ref(),
        undefined,
        ref(false),
      )
    })

    await nextTick()
    await runAlign(result[10])

    const [ready, offsetX, offsetY, , , , arrowYRef, scaleX, scaleY] = result
    expect(ready.value).toBe(true)
    expect([scaleX.value, scaleY.value]).toEqual([1, 1])
    expect(offsetX.value).toBe(x)
    expect(offsetY.value).toBe(y)
    expect(arrowYRef.value).toBe(arrowY)
    // Measuring leaves the inline position untouched
    expect(popup.style.left).toBe('-1000vw')
    expect(popup.style.right).toBe('')
  })

  it('skips alignment and preserves popup offsets when target becomes hidden', async () => {
    // Regression test: `useAlign` receives `target` as a Vue `Ref`. Checking
    // `isDOM(target) && !isVisible(target)` without unwrapping `.value` always
    // evaluated to `false`, so hiding a trigger (e.g. hover-only button
    // switching to `display: none`) caused re-align to read a 0x0 rect at
    // (0, 0) and jump the open popup to the top-left corner of the viewport.
    const placements: BuildInPlacements = {
      bottomLeft: {
        points: ['tl', 'bl'],
        offset: [0, 4],
        targetOffset: [0, 0],
        overflow: {},
      },
    }

    let targetRect = new DOMRect(120, 80, 22, 22)
    let visible = true
    const target = document.createElement('div')
    Object.defineProperty(target, 'offsetParent', {
      configurable: true,
      get: () => (visible ? document.body : null),
    })
    Object.defineProperty(target, 'getBoundingClientRect', {
      configurable: true,
      value: () => targetRect,
    })

    const { element: popup } = createRectElement({ x: 0, y: 0, width: 80, height: 30 })
    document.body.appendChild(target)
    document.body.appendChild(popup)

    const onPopupAlign = vi.fn()
    scope = effectScope()
    let result!: ReturnType<typeof useAlign>

    scope.run(() => {
      result = useAlign(
        ref(true),
        shallowRef(popup),
        shallowRef(target),
        ref('bottomLeft'),
        ref(placements),
        ref(),
        onPopupAlign,
        ref(false),
      )
    })

    await nextTick()
    await runAlign(result[10])

    const [ready, offsetX, offsetY, , , , , , , , triggerAlign] = result
    expect(ready.value).toBe(true)
    expect(offsetX.value).toBe(120)
    expect(offsetY.value).toBe(106)
    expect(onPopupAlign).toHaveBeenCalledTimes(1)

    // Hide the trigger (`display: none`): offsetParent is null and rect collapses to 0x0 at (0, 0)
    visible = false
    targetRect = new DOMRect(0, 0, 0, 0)
    await runAlign(triggerAlign)

    // Popup stays anchored at its previous coordinates instead of jumping to (0, 0)
    expect(offsetX.value).toBe(120)
    expect(offsetY.value).toBe(106)
    expect(onPopupAlign).toHaveBeenCalledTimes(1)

    // Showing the trigger again resumes alignment cleanly
    visible = true
    targetRect = new DOMRect(140, 90, 22, 22)
    await runAlign(triggerAlign)

    expect(offsetX.value).toBe(140)
    expect(offsetY.value).toBe(116)
    expect(onPopupAlign).toHaveBeenCalledTimes(2)
  })

  it('does not align when target is initially hidden', async () => {
    const placements: BuildInPlacements = {
      bottomLeft: {
        points: ['tl', 'bl'],
        offset: [0, 4],
        overflow: {},
      },
    }

    const target = document.createElement('div')
    Object.defineProperty(target, 'offsetParent', {
      configurable: true,
      get: () => null,
    })
    Object.defineProperty(target, 'getBoundingClientRect', {
      configurable: true,
      value: () => new DOMRect(0, 0, 0, 0),
    })
    const { element: popup } = createRectElement({ x: 0, y: 0, width: 80, height: 30 })
    document.body.appendChild(target)
    document.body.appendChild(popup)

    const onPopupAlign = vi.fn()
    scope = effectScope()
    let result!: ReturnType<typeof useAlign>

    scope.run(() => {
      result = useAlign(
        ref(true),
        shallowRef(popup),
        shallowRef(target),
        ref('bottomLeft'),
        ref(placements),
        ref(),
        onPopupAlign,
        ref(false),
      )
    })

    await nextTick()
    await runAlign(result[10])

    expect(result[0].value).toBe(false)
    expect(onPopupAlign).not.toHaveBeenCalled()
  })

  it('still aligns array point targets', async () => {
    const placements: BuildInPlacements = {
      bottomLeft: {
        points: ['tl', 'bl'],
        offset: [0, 4],
        overflow: {},
      },
    }

    const { element: popup } = createRectElement({ x: 0, y: 0, width: 80, height: 30 })
    document.body.appendChild(popup)

    scope = effectScope()
    let result!: ReturnType<typeof useAlign>

    scope.run(() => {
      result = useAlign(
        ref(true),
        shallowRef(popup),
        shallowRef([120, 80]),
        ref('bottomLeft'),
        ref(placements),
        ref(),
        undefined,
        ref(false),
      )
    })

    await nextTick()
    await runAlign(result[10])

    expect(result[0].value).toBe(true)
    expect(result[1].value).toBe(120)
    expect(result[2].value).toBe(84)
  })
})
