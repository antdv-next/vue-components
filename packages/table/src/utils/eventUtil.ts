/** Calls a listener given as a prop. Vue merges several of the same name into an array. */
export function callHandler(handler: any, event: Event) {
  if (Array.isArray(handler)) {
    handler.forEach(fn => fn?.(event))
  }
  else {
    handler?.(event)
  }
}
