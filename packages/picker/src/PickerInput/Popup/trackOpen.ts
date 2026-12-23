import type { PopupState } from './interface'

/**
 * Calls a render function again on every opening, since it may read what is not reactive.
 * Vapor uses `trackOpen.vapor.ts` in its place.
 */
export default function trackOpen(state: PopupState) {
  void state.open
}
