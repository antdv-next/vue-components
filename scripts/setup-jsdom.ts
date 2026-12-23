/**
 * jsdom goes on calling animation frames that are asked for once its window is closed, and
 * then crashes the run if one throws. `resize-observer-polyfill` does that: it keeps the
 * function and asks 20ms after a change, which can be after the last test of a file.
 */
if (typeof window !== 'undefined') {
  const { close, requestAnimationFrame } = window
  let isClosed = false

  window.requestAnimationFrame = globalThis.requestAnimationFrame = callback => isClosed ? 0 : requestAnimationFrame.call(window, callback)
  window.close = () => {
    isClosed = true
    close.call(window)
  }
}
