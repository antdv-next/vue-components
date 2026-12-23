let current: any

/** Runs `setup` of a trigger that renders its popup into another portal than the default one. */
export function withPortal<T>(portal: any, setup: () => T): T {
  const prev = current
  current = portal
  try {
    return setup()
  }
  finally {
    current = prev
  }
}

/**
 * Call it once in `setup`. It is for that trigger only: a Vapor build also creates the
 * target while `setup` runs, and with it the triggers in there.
 */
export function getPortal() {
  const portal = current
  current = undefined
  return portal
}
