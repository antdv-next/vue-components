import * as Vue from 'vue'
import Story from './Story.vue'
import Variant from './Variant.vue'
import { report, reportWarning, storyId } from './variants'

const stories = import.meta.glob<{ default: Vue.Component }>('../../packages/*/docs/**/*.stories.vue')

async function mountStory() {
  const load = stories[`../../packages/${storyId}.stories.vue`]
  if (!load)
    throw new Error(`Unknown story "${storyId}"`)
  const { default: component } = await load()

  // A plain Vapor app, without `vaporInteropPlugin`: whatever still depends on the
  // Virtual DOM has to show up as missing here rather than work by accident.
  const create: typeof Vue.createApp = __VAPOR__ ? (Vue as any).createVaporApp : Vue.createApp
  const app = create(component)
  app.component('Story', Story)
  app.component('Variant', Variant)
  app.config.errorHandler = error => report(error)
  if (__VAPOR__) {
    app.config.warnHandler = (message, _instance, trace) => {
      console.warn(`[Vue warn]: ${message}${trace}`)
      reportWarning(message)
    }
  }
  app.mount('#app')
}

window.addEventListener('unhandledrejection', event => report(event.reason))
mountStory().then(() => report(), report)
