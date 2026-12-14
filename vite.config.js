import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import {localPreview} from './scripts/local-preview.mjs'
export default defineConfig({
  base: './',
  plugins: [react(),localPreview()],
  build: {
    assetsInlineLimit: 150000,
    rolldownOptions: {output:{codeSplitting:{groups:[
      {name:'react',test:/node_modules\/(?:react|react-dom|scheduler)\//},
      {name:'course',test:/src\/course\//}
    ]}}}
  }
})
