import type { CustomizeComponent } from '../interface'
// @ts-expect-error `createPlainElement` is only in Vue 3.6
import { createPlainElement } from 'vue'

/** A component for a tag, as nothing but a component skips the lookup by name. */
const TableTag = Object.assign(
  (_props: any, { attrs, slots }: any) => createPlainElement('table', { $: [() => attrs] }, slots, true),
  { __vapor: true, inheritAttrs: false },
)

/** `toTag` for Vapor. The other tags are not worth an instance for each row: nobody has a component `Tr`. */
export default function toTag(component: CustomizeComponent): any {
  return component === 'table' ? TableTag : component
}
