import { build } from 'esbuild'
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.dirname(fileURLToPath(import.meta.url))
const target = path.resolve(root, '../client.js')
const result = await build({
  entryPoints: [path.join(root, 'main.js')],
  bundle: true,
  minify: true,
  format: 'cjs',
  platform: 'browser',
  target: ['chrome120'],
  loader: { '.css': 'text' },
  write: false,
  legalComments: 'none',
  define: { 'process.env.NODE_ENV': '"production"' },
})
const source = result.outputFiles[0].text
const bridge = [
  '    var module = { exports: {} }',
  '    var exports = module.exports',
  "    const React = require('react')",
  '    window.__wereadShelfReact = React',
  '    window.__wereadShelfReactBridge = function ShelfReactBridge() {',
  '      const ref = React.useRef(null)',
  '      React.useEffect(() => {',
  '        const vue = window.__wereadShelfVue',
  '        const app = vue.createApp(vue.App)',
  '        app.use(vue.ElementPlus)',
  '        app.mount(ref.current)',
  '        return () => app.unmount()',
  '      }, [])',
  "      return React.createElement('div', { ref, className: 'wrs-vue-root' })",
  '    }',
  "    return { inject: ['slots', 'locale'], apply(ctx) { window.__wereadShelfMount(ctx) } }",
].join('\n')
const output = `/** WeRead Shelf UI — Vue 3 + Element Plus, bundled locally. */\nwindow.__ModuleLoader__.load({\n  id: '@local/dsh-weread-shelf',\n  factory(require) {\n${source}\n${bridge}\n  },\n})\n`
await fs.writeFile(target, output)
console.log(`Built ${path.relative(root, target)} (${Math.round(Buffer.byteLength(output) / 1024)} KiB)`)
