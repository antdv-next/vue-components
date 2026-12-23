import { defineComponent, h } from 'vue'

export default defineComponent((_, { slots }) => () => h('section', slots.default?.()))
