import { existsSync, readFileSync, statSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import ts from 'typescript'

export interface Import {
  id: string
  /** Imported names: `default`, `*`, or none for a side effect. */
  names: string[]
}

interface Module {
  imports: Import[]
  /** Calls `Symbol()` once per module, so there is another one each time it is emitted. */
  createsSymbol: boolean
}

const cache = new Map<string, Module>()

/** Puts all but the imports in a function. */
function hoistImports(script: string) {
  const { statements } = ts.createSourceFile('setup.tsx', script, ts.ScriptTarget.ESNext, false, ts.ScriptKind.TSX)
  const [imports, rest] = [true, false].map(wanted => statements
    .filter(statement => ts.isImportDeclaration(statement) === wanted)
    .map(statement => script.slice(statement.pos, statement.end))
    .join('\n'))
  return `${imports}\nasync () => {\n${rest}\n}`
}

/** The code of `<script>` blocks, or the file itself. Types are gone where nothing else is needed. */
function toScript(file: string, code: string) {
  if (file.endsWith('.vue')) {
    return [...code.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)]
      // `<script setup>` runs for each instance, which its imports do not mind
      .map(([, attrs, script]) => /\bsetup\b/.test(attrs) ? hoistImports(script) : script)
      .join('\n')
  }
  // Drops imports that are used as types only, like the real build does. Not for SFCs,
  // where the template may use them.
  return /\.tsx?$/.test(file)
    ? ts.transpileModule(code, { fileName: file, compilerOptions: { target: ts.ScriptTarget.ESNext, module: ts.ModuleKind.ESNext, jsx: ts.JsxEmit.Preserve } }).outputText
    : code
}

function specifierNames(elements: ts.NodeArray<ts.ImportSpecifier | ts.ExportSpecifier>) {
  return elements.filter(item => !item.isTypeOnly).map(item => (item.propertyName ?? item.name).text)
}

/** What a module imports at runtime, `export ... from` and `import()` included. */
export function analyzeCode(file: string, code: string): Module {
  const script = toScript(file, code)
  const cacheKey = `${file.split('.').pop()}\0${script}`
  const cached = cache.get(cacheKey)
  if (cached)
    return cached

  const source = ts.createSourceFile('module.tsx', script, ts.ScriptTarget.ESNext, false, ts.ScriptKind.TSX)
  const module: Module = { imports: [], createsSymbol: false }
  const add = (specifier: ts.Node | undefined, names: string[]) => {
    if (specifier && ts.isStringLiteralLike(specifier))
      module.imports.push({ id: specifier.text, names })
  }

  const visit = (node: ts.Node, inFunction = false): void => {
    if (ts.isImportDeclaration(node)) {
      const { importClause } = node
      if (!importClause) {
        add(node.moduleSpecifier, [])
      }
      else if (!importClause.isTypeOnly) {
        const { name, namedBindings } = importClause
        const names = [
          ...name ? ['default'] : [],
          ...!namedBindings ? [] : ts.isNamespaceImport(namedBindings) ? ['*'] : specifierNames(namedBindings.elements),
        ]
        if (names.length)
          add(node.moduleSpecifier, names)
      }
    }
    else if (ts.isExportDeclaration(node)) {
      const { exportClause } = node
      const names = exportClause && ts.isNamedExports(exportClause) ? specifierNames(exportClause.elements) : ['*']
      if (!node.isTypeOnly && names.length)
        add(node.moduleSpecifier, names)
    }
    else if (ts.isCallExpression(node)) {
      if (node.expression.kind === ts.SyntaxKind.ImportKeyword)
        add(node.arguments[0], ['*'])
      else if (!inFunction && ts.isIdentifier(node.expression) && node.expression.text === 'Symbol')
        module.createsSymbol = true
    }
    ts.forEachChild(node, child => visit(child, inFunction || ts.isFunctionLike(node)))
  }
  visit(source)
  cache.set(cacheKey, module)
  return module
}

export function analyzeFile(file: string) {
  return analyzeCode(file, readFileSync(file, 'utf-8'))
}

const sourceExtensions = ['.ts', '.tsx', '.vue']

/** Whether `stem` of a package's `src` is a file that the build emits as `dist/<stem>.js`. */
export function hasSource(stem: string) {
  return sourceExtensions.some(extension => existsSync(stem + extension))
}

/** Finds the source of an import without extension, or with the one of the output. */
export function resolveSource(base: string) {
  const stem = base.replace(/\.js$/, '')
  return [base, `${stem}.ts`, `${stem}.tsx`, `${base}/index.ts`, `${base}/index.tsx`]
    .find(file => existsSync(file) && statSync(file).isFile())
}

export function resolveRelative(file: string, id: string) {
  return id.startsWith('.') ? resolveSource(resolve(dirname(file), id)) : undefined
}
