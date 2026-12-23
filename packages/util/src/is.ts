/**
 * Check if a value is neither `null` nor `undefined`.
 */
export function isNonNullable<T>(value: T): value is NonNullable<T> {
  return value !== undefined && value !== null
}

/**
 * Check whether a value should be treated as renderable content.
 *
 * Returns `false` only for `null`, `undefined`, `false`, and `''`; all other
 * values, including `0` and `true`, are treated as renderable.
 *
 * This is a compatibility-oriented presence check, not a complete Vue node
 * validator.
 */
export function isVueRenderable<T>(
  value: T,
): value is Exclude<NonNullable<T>, false | ''> {
  return isNonNullable(value) && value !== false && value !== ''
}

/** What renders as nothing in a slot or a template. */
export function isEmptyNode(node: unknown) {
  return node == null || typeof node === 'boolean'
}
