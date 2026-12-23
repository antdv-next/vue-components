/**
 * `tsc` that also reads SFCs, which is all `vue-tsc` is. It runs on the Volar
 * packages `vite-plugin-dts` already brings along.
 *
 *     node scripts/typecheck.mjs --noEmit -p tsconfig.typecheck.json
 */
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const requireVolar = createRequire(createRequire(require.resolve('vite-plugin-dts')).resolve('unplugin-dts'))
const { runTsc } = requireVolar('@volar/typescript/lib/quickstart/runTsc')
const vue = require('@vue/language-core')

const extensions = ['.vue']

runTsc(require.resolve('typescript/lib/tsc'), { extraSupportedExtensions: extensions, extraExtensionsToRemove: [] }, (ts, options) => {
  const { configFilePath } = options.options
  const { vueOptions } = typeof configFilePath === 'string'
    ? vue.createParsedCommandLine(ts, ts.sys, configFilePath.replaceAll('\\', '/'))
    : { vueOptions: vue.getDefaultCompilerOptions() }
  return { languagePlugins: [vue.createVueLanguagePlugin(ts, options.options, vueOptions, id => id)] }
})
