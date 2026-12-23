import type { CSSProperties } from 'vue'

export const VALUE_KEYS = [
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
  'Home',
  'End',
  'PageUp',
  'PageDown',
]

// Opacity keeps inputs focusable and exposed to assistive technology.
// Inline styles also cover consumers that do not load our stylesheet.
export const RANGE_INPUT_STYLE: CSSProperties = {
  position: 'absolute',
  inset: 0,
  width: '100%',
  height: '100%',
  margin: 0,
  padding: 0,
  opacity: 0,
  pointerEvents: 'none',
}

export type AxisType = 'x' | 'y'
