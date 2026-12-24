import type { Ref } from 'vue'
import canUseDom from '@v-c/util/dist/Dom/canUseDom'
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
  /** The Trigger, which exposes the `popupElement` */
  popupRef?: Ref<any>
}

const MENU_SELECTOR = '[role="menu"]'

function hasSubMenuClass(menu: Element, inline = false) {
  return Array.from(menu.classList).some(
    name => name.endsWith('-sub')
      && (!inline || menu.classList.contains(`${name.slice(0, -4)}-inline`)),
  )
}

/** The menu which handles the key event. Inline submenus belong to their parent menu. */
function getOwnerMenu(target: EventTarget | null): Element | null {
  let menu = target instanceof Element ? target.closest(MENU_SELECTOR) : null
  while (menu && hasSubMenuClass(menu, true)) {
    menu = menu.parentElement?.closest(MENU_SELECTOR) ?? null
  }
  return menu
}

export default function useAccessibility({
  open,
  triggerRef,
  onOpenChange,
  autoFocus,
  overlayRef,
  popupRef,
}: UseAccessibilityProps) {
  const focusMenuRef = shallowRef(false)
  const handleCloseMenuAndReturnFocus = () => {
    if (open.value) {
      triggerRef.value?.focus?.()
      onOpenChange?.(false)
    }
  }

  /**
   * An overlay component which does not expose `focus` can still render a menu, maybe next to
   * other nodes. Its own element is not reliable then, so look for the menu in the popup.
   */
  const getFallbackPopup = (): Element | null => {
    if (overlayRef?.value?.isFocusForwarded?.() !== false) {
      return null
    }
    const popupElement = popupRef?.value?.popupElement
    return popupElement?.querySelector(MENU_SELECTOR) ? popupElement : null
  }

  const focusMenu = (options?: FocusOptions) => {
    const overlay = overlayRef?.value
    if (!overlay?.focus) {
      return false
    }

    const activeElement = document.activeElement
    const fallbackMenu = getFallbackPopup()?.querySelector<HTMLElement>(MENU_SELECTOR)
    ;(fallbackMenu ?? overlay).focus(options)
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
    const fallbackPopup = getFallbackPopup()
    if (fallbackPopup) {
      return fallbackPopup
    }
    const list = unref(overlay.list)
    if (list instanceof Element) {
      return list
    }
    const element = overlay.getElement?.()
    return element instanceof Element ? element : null
  }

  /** Whether Escape belongs to a popup submenu or a nested popup, not to this dropdown. */
  const isEscapeOwnedByOthers = (target: EventTarget | null) => {
    const overlayElement = getOverlayElement()
    const rootMenu = overlayElement?.matches(MENU_SELECTOR)
      ? overlayElement
      : overlayElement?.querySelector(MENU_SELECTOR)
    const ownerMenu = getOwnerMenu(target)

    if (!rootMenu || !ownerMenu || ownerMenu === rootMenu) {
      return false
    }

    // The dropdown itself is placed in a menu, e.g. in an item of a sidebar menu.
    const trigger = triggerRef.value
    const triggerElement = trigger instanceof Element ? trigger : trigger?.$el
    if (triggerElement && ownerMenu.contains(triggerElement)) {
      return false
    }

    // Another standalone menu next to the root menu in a custom overlay.
    const siblingMenu = !!overlayElement?.contains(ownerMenu)
      && !rootMenu.contains(ownerMenu)
      && !hasSubMenuClass(ownerMenu)
    return !siblingMenu
  }

  const handleKeyDown = (event: any) => {
    switch (event.keyCode) {
      case ESC:
        if (!isEscapeOwnedByOthers(event.target)) {
          handleCloseMenuAndReturnFocus()
        }
        break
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
    // The immediate run also happens in server rendering
    if (!canUseDom()) {
      return
    }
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
