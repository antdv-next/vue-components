import { defineConfig } from 'vitest/config'
import { defineVaporProjects } from './vitest.vapor.ts'

export default defineConfig({
  test: {
    projects: ['packages/*', 'perf', 'scripts', ...defineVaporProjects()],
  },
})
