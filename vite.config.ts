import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig(({ command, isPreview }) => ({
  define: { __LOCAL_ARTIFACT_PREVIEW__: JSON.stringify(command === 'serve' && !isPreview) },
  plugins: [react()],
  base: './',
  build: {
    license: { fileName: 'THIRD-PARTY-NOTICES.md' },
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/three/build/three.core.js')) return 'three-core'
          if (id.includes('/three/build/three.module.js')) return 'three-webgl'
        },
      },
    },
  },
  test: { include: ['tests/**/*.test.ts'], maxWorkers: 2 },
}))
