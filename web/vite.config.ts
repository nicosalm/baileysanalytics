import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'node:path'
import { execSync } from 'node:child_process'
import { visualizer } from 'rollup-plugin-visualizer'

// CI sets GITHUB_SHA; local builds read it from git
const commitSha = (() => {
  try {
    return process.env.GITHUB_SHA || execSync('git rev-parse HEAD').toString().trim()
  } catch {
    return ''
  }
})()

// recharts and everything only it uses must share one chunk. left out, a dependency can land in a
// page's chunk, and the two chunks then import each other and crash when that page loads first
const CHART_PACKAGES = [
  'recharts',
  'd3-[^\\\\/]+',
  'victory-vendor',
  'internmap',
  'es-toolkit',
  '@reduxjs[\\\\/]toolkit',
  'redux',
  'redux-thunk',
  'react-redux',
  'reselect',
  'immer',
  'react-is',
  'eventemitter3',
  'decimal\\.js-light',
  'tiny-invariant',
]

const rejectChunkCycles = (): Plugin => ({
  name: 'reject-chunk-cycles',
  generateBundle(_, bundle) {
    const done = new Set<string>()
    const visit = (file: string, path: string[]) => {
      if (path.includes(file)) this.error(`chunks import each other: ${[...path.slice(path.indexOf(file)), file].join(' -> ')}`)
      const chunk = bundle[file]
      if (done.has(file) || chunk?.type !== 'chunk') return
      for (const next of chunk.imports) visit(next, [...path, file])
      done.add(file)
    }
    for (const file of Object.keys(bundle)) visit(file, [])
  },
})

export default defineConfig({
  define: {
    __COMMIT_SHA__: JSON.stringify(commitSha),
    // drops the unused debug logging and tracing code from the @sentry/browser bundle
    __SENTRY_DEBUG__: false,
    __SENTRY_TRACING__: false,
  },
  plugins: [
    react(),
    tailwindcss(),
    rejectChunkCycles(),
    // ANALYZE=1 pnpm build writes the report outside dist so it is never deployed
    process.env.ANALYZE ? visualizer({ filename: 'bundle-stats.html', gzipSize: true, brotliSize: true }) : null,
  ],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  build: {
    // SOURCEMAPS=1 is set in CI, which uploads the maps to GlitchTip and deletes them before deploying
    sourcemap: process.env.SOURCEMAPS ? 'hidden' : false,
    rolldownOptions: {
      output: {
        codeSplitting: {
          includeDependenciesRecursively: false,
          groups: [
            { name: 'react', test: /[\\/]node_modules[\\/](react|react-dom|react-router|react-router-dom|scheduler)[\\/]/, priority: 30 },
            { name: 'charts', test: new RegExp(`[\\\\/]node_modules[\\\\/](${CHART_PACKAGES.join('|')})[\\\\/]`), priority: 20 },
            { name: 'icons', test: /[\\/]node_modules[\\/]lucide-react[\\/]/, priority: 10 },
          ],
        },
      },
    },
  },
  server: {
    port: 5173,
    host: true,
    allowedHosts: ['localhost', '127.0.0.1', '.ngrok-free.app'],
    proxy: {
      '/api': {
        // the port fixed in api/wrangler.toml
        target: process.env.API_URL ?? 'http://localhost:8788',
        changeOrigin: true,
      },
    },
  },
})
