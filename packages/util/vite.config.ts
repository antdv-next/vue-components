import { defineDualPackageConfig } from '../../scripts/vite.package.ts'

// Its other files have no components and serve both outputs.
export default defineDualPackageConfig({ vaporEntries: ['src/**/*.vapor.ts'] })
