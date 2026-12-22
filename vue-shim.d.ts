// For `pnpm typecheck` only: plain `tsc` cannot read SFCs. Their types are checked
// when a package emits its declarations.
declare module '*.vue' {
  import type { DefineComponent } from 'vue'

  const component: DefineComponent<any, any, any>
  export default component
}
