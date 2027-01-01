import { appendFileSync, readFileSync } from 'node:fs'
import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

/** Served file that lists every third-party license shipped with the site. */
const THIRD_PARTY_LICENSES_FILE = 'third-party-licenses.txt'

/**
 * Vite's license list covers the JavaScript packages in the bundle only. Fonts,
 * the chart library's NOTICE text and adapted source files are appended from a
 * hand-maintained supplement once the build has written the list.
 */
function thirdPartyNoticesSupplement(): Plugin {
  let outDir = 'dist'
  return {
    name: 'third-party-notices-supplement',
    apply: 'build',
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir)
    },
    closeBundle() {
      const supplement = readFileSync(
        path.resolve(__dirname, 'docs/licenses/third-party-supplement.md'),
        'utf8',
      )
      appendFileSync(path.join(outDir, THIRD_PARTY_LICENSES_FILE), `\n\n${supplement}`)
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), thirdPartyNoticesSupplement()],
  build: {
    license: { fileName: THIRD_PARTY_LICENSES_FILE },
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 57341,
    strictPort: true,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:57342',
        changeOrigin: true,
        ws: true,
      },
    },
  },
  define: {
    'process.env.NODE_ENV': JSON.stringify(process.env.NODE_ENV ?? 'development'),
    'process.env.DRAGGABLE_DEBUG': JSON.stringify(''),
  },
})
