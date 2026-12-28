import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import { kindsitePlugin } from './build/kindsitePlugin.ts'

export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss(), kindsitePlugin(loadEnv(mode, process.cwd(), 'VITE_'))],
}))
