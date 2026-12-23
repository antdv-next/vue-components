import type { AriaAttributes, ClassValue, HTMLAttributes, StyleValue } from 'vue'

type Booleanish = boolean | 'true' | 'false'
type Numberish = number | string

type NativeEventName
  = | 'onCopy'
    | 'onCut'
    | 'onPaste'
    | 'onCompositionend'
    | 'onCompositionstart'
    | 'onCompositionupdate'
    | 'onDrag'
    | 'onDragend'
    | 'onDragenter'
    | 'onDragexit'
    | 'onDragleave'
    | 'onDragover'
    | 'onDragstart'
    | 'onDrop'
    | 'onFocusin'
    | 'onFocusout'
    | 'onBeforeinput'
    | 'onFormdata'
    | 'onInput'
    | 'onReset'
    | 'onSubmit'
    | 'onFullscreenchange'
    | 'onFullscreenerror'
    | 'onLoad'
    | 'onError'
    | 'onKeydown'
    | 'onKeypress'
    | 'onKeyup'
    | 'onDblclick'
    | 'onMousedown'
    | 'onMouseenter'
    | 'onMouseleave'
    | 'onMousemove'
    | 'onMouseout'
    | 'onMouseover'
    | 'onMouseup'
    | 'onAbort'
    | 'onCanplay'
    | 'onCanplaythrough'
    | 'onDurationchange'
    | 'onEmptied'
    | 'onEncrypted'
    | 'onEnded'
    | 'onLoadeddata'
    | 'onLoadedmetadata'
    | 'onLoadstart'
    | 'onPause'
    | 'onPlay'
    | 'onPlaying'
    | 'onProgress'
    | 'onRatechange'
    | 'onSeeked'
    | 'onSeeking'
    | 'onStalled'
    | 'onSuspend'
    | 'onTimeupdate'
    | 'onVolumechange'
    | 'onWaiting'
    | 'onScroll'
    | 'onScrollend'
    | 'onTouchcancel'
    | 'onTouchend'
    | 'onTouchmove'
    | 'onTouchstart'
    | 'onAuxclick'
    | 'onClick'
    | 'onContextmenu'
    | 'onGotpointercapture'
    | 'onLostpointercapture'
    | 'onPointerdown'
    | 'onPointermove'
    | 'onPointerup'
    | 'onPointercancel'
    | 'onPointerenter'
    | 'onPointerleave'
    | 'onPointerover'
    | 'onPointerout'
    | 'onBeforetoggle'
    | 'onToggle'
    | 'onWheel'
    | 'onAnimationcancel'
    | 'onAnimationstart'
    | 'onAnimationend'
    | 'onAnimationiteration'
    | 'onSecuritypolicyviolation'
    | 'onTransitioncancel'
    | 'onTransitionend'
    | 'onTransitionrun'
    | 'onTransitionstart'

type NativeEventAttrs = {
  [Name in NativeEventName]?: Extract<HTMLAttributes[Name], (...args: any[]) => any>
}

/**
 * `HTMLAttributes` without `id`, `placeholder`, `prefix`, `onFocus`, `onBlur`, `onChange`,
 * `onSelect` and `onInvalid`. Written out, because the SFC compiler cannot resolve it: its events
 * are a mapped type over `keyof`.
 */
export interface SharedHTMLAttrs extends AriaAttributes, NativeEventAttrs {
  innerHTML?: string
  class?: ClassValue
  style?: StyleValue
  accesskey?: string
  contenteditable?: Booleanish | 'inherit' | 'plaintext-only'
  contextmenu?: string
  dir?: string
  draggable?: Booleanish
  enterkeyhint?: 'enter' | 'done' | 'go' | 'next' | 'previous' | 'search' | 'send'
  /** @deprecated Use `enterkeyhint` instead. */
  enterKeyHint?: 'enter' | 'done' | 'go' | 'next' | 'previous' | 'search' | 'send'
  hidden?: Booleanish | '' | 'hidden' | 'until-found'
  inert?: Booleanish
  lang?: string
  spellcheck?: Booleanish
  tabindex?: Numberish
  title?: string
  translate?: 'yes' | 'no'
  radiogroup?: string
  role?: string
  about?: string
  datatype?: string
  inlist?: any
  property?: string
  resource?: string
  typeof?: string
  vocab?: string
  autocapitalize?: string
  autocorrect?: string
  autosave?: string
  color?: string
  itemprop?: string
  itemscope?: Booleanish
  itemtype?: string
  itemid?: string
  itemref?: string
  results?: Numberish
  security?: string
  unselectable?: 'on' | 'off'
  inputmode?: 'none' | 'text' | 'tel' | 'url' | 'email' | 'numeric' | 'decimal' | 'search'
  is?: string
  exportparts?: string
  part?: string
}
