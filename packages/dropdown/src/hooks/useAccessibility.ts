import type { Ref } from 'vue'
import KeyCode from '@v-c/util/dist/KeyCode'
import raf from '@v-c/util/dist/raf'
import { shallowRef, unref, watch } from 'vue'

const { ESC, TAB } = KeyCode

interface UseAccessibilityProps {
  open: Ref<boolean>
  triggerRef: Ref<any>
  onOpenChange?: (open: boolean) => void
  autoFocus?: Ref<boolean>
  overlayRef?: Ref<any>
}

export default function useAccessibility({
  open,
  triggerRef,
  onOpenChange,
  autoFocus,
  overlayRef,
}: UseAccessibilityProps) {
  const focusMenuRef = shallowRef(false)
  const handleCloseMenuAndReturnFocus = () => {
    if (open.value) {
      triggerRef.value?.focus?.()
      onOpenChange?.(false)
    }
  }

  const focusMenu = (options?: FocusOptions) => {
    const overlay = overlayRef?.value
    if (!overlay?.focus) {
      return false
    }

    const activeElement = document.activeElement
    overlay.focus(options)
    // The overlay may wrap the real menu (e.g. `<div><Menu /></div>`), so
    // fall back to its focusable descendants when focus did not move.
    if (document.activeElement === activeElement) {
      for (const selector of ['[role="menu"]', '[tabindex]']) {
        const focusTarget = overlay.querySelector?.(selector) as HTMLElement | null
        focusTarget?.focus(options)
        if (document.activeElement !== activeElement) {
          break
        }
      }
    }

    const focused = document.activeElement !== activeElement
    focusMenuRef.value = focused
    return focused
  }

  const getOverlayElement = (): Element | null => {
    const overlay = overlayRef?.value
    if (!overlay) {
      return null
    }
    if (overlay instanceof Element) {
      return overlay
    }
    const list = unref(overlay.list)
    if (list instanceof Element) {
      return list
    }
    const element = overlay.getElement?.()
    return element instanceof Element ? element : null
  }

  const handleKeyDown = (event: any) => {
    switch (event.keyCode) {
      case ESC: {
        // Portaled popup submenus own Escape. Inline mode submenus retain
        // outer close/focus, even when popup containers are customized.
        const overlayElement = getOverlayElement()
        const rootMenu = overlayElement?.matches('[role="menu"]')
          ? overlayElement
          : overlayElement?.querySelector('[role="menu"]')
        const targetMenu: Element | null = event.target instanceof Element
          ? event.target.closest('[role="menu"]')
          : null
        const inlineSubmenu = !!targetMenu
          && !!rootMenu?.contains(targetMenu)
          && Array.from(targetMenu.classList).some(
            name => name.endsWith('-sub')
              && targetMenu.classList.contains(`${name.slice(0, -4)}-inline`),
          )
        if (rootMenu && targetMenu && targetMenu !== rootMenu && !inlineSubmenu) {
          break
        }
        handleCloseMenuAndReturnFocus()
        break
      }
      case TAB: {
        let focusResult: boolean = false
        if (!focusMenuRef.value) {
          focusResult = focusMenu()
        }

        if (focusResult) {
          event.preventDefault()
        }
        else {
          handleCloseMenuAndReturnFocus()
        }
        break
      }
    }
  }
  watch(open, (_n, _o, onCleanup) => {
    if (open.value) {
      window.addEventListener('keydown', handleKeyDown)
      let rafId: number | undefined
      if (autoFocus?.value) {
        // FIXME: hack with raf
        rafId = raf(() => focusMenu({ preventScroll: true }), 3)
      }
      onCleanup(() => {
        if (rafId !== undefined) {
          raf.cancel(rafId)
        }
        window.removeEventListener('keydown', handleKeyDown)
        focusMenuRef.value = false
      })
    }
    else {
      onCleanup(() => {
        focusMenuRef.value = false
      })
    }
  }, { immediate: true })
}
