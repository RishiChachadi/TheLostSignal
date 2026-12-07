import { defineConfig } from '@playwright/test'

const softwareGl = process.env.PLAYWRIGHT_SOFTWARE_GL === '1'
const nativeGl = process.env.PLAYWRIGHT_NATIVE_GL === '1'

export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.ts',
  timeout: 35_000,
  workers: 1,
  reporter: 'list',
  use: {
    baseURL: 'http://127.0.0.1:4179',
    viewport: { width: 960, height: 600 },
    channel: process.env.PLAYWRIGHT_CHROME === '1' ? 'chrome' : undefined,
    launchOptions: {
      args: nativeGl ? ['--enable-gpu', '--use-gl=angle', '--use-angle=gl']
        : softwareGl ? ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : [],
    },
    trace: 'retain-on-failure',
  },
  webServer: {
    command: process.env.ARTIFACT_PREVIEW === '1'
      ? 'npm run dev -- --host 127.0.0.1 --port 4179 --strictPort'
      : 'npm run preview -- --host 127.0.0.1 --port 4179 --strictPort',
    url: 'http://127.0.0.1:4179',
  },
})
