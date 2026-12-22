/**
 * Restores the controlled `checked` of an input. Module level and in a plain
 * `.ts` file so the Virtual DOM and the Vapor build share one map: a radio group
 * may mix both.
 */
export const inputRestorers = new WeakMap<HTMLInputElement, () => void>()
