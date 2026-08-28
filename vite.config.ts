/// <reference types="vitest" />
/// <reference types="node" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import * as fs from 'fs'
import * as path from 'path'

let apiToken = ''
try {
  const envPath = path.resolve('.env')
  const envContent = fs.readFileSync(envPath, 'utf-8')
  const tokenMatch = envContent.match(/VITE_REPLICATE_API_TOKEN=(.+)/)
  if (tokenMatch) {
    apiToken = tokenMatch[1].trim()
    // Use process.stdout instead of console for Node.js environment
    if (typeof process !== 'undefined' && process.stdout) {
      process.stdout.write('🔑 API token loaded from .env file\n')
    }
  }
} catch (error) {
  if (typeof process !== 'undefined' && process.stdout) {
    process.stdout.write('⚠️ Could not read .env file for API token\n')
  }
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
    css: true,
  },
  server: {
    proxy: {
      '/api/replicate': {
        target: 'https://api.replicate.com',
        changeOrigin: true,
        secure: true,
        rewrite: (path) => {
          const newPath = path.replace(/^\/api\/replicate/, '/v1')
          if (typeof process !== 'undefined' && process.stdout) {
            process.stdout.write(`🔄 Rewriting path: ${path} -> https://api.replicate.com${newPath}\n`)
          }
          return newPath
        },
        configure: (proxy) => {
          proxy.on('error', (err) => {
            if (typeof process !== 'undefined' && process.stdout) {
              process.stdout.write(`🔴 Proxy error: ${err.message}\n`)
            }
          });
          proxy.on('proxyReq', (proxyReq) => {
            if (typeof process !== 'undefined' && process.stdout) {
              process.stdout.write(`🔄 Proxying request: ${proxyReq.method} ${proxyReq.path}\n`)
            }
            // Don't override existing headers, just add if missing
            if (!proxyReq.getHeader('Accept')) {
              proxyReq.setHeader('Accept', 'application/json');
            }
            if (!proxyReq.getHeader('Content-Type')) {
              proxyReq.setHeader('Content-Type', 'application/json');
            }
            // Add Authorization header from .env file
            if (!proxyReq.getHeader('Authorization') && apiToken) {
              proxyReq.setHeader('Authorization', `Token ${apiToken}`);
              if (typeof process !== 'undefined' && process.stdout) {
                process.stdout.write('🔑 Added Authorization header from .env\n')
              }
            }
            if (typeof process !== 'undefined' && process.stdout) {
              process.stdout.write(`📋 Final headers: ${JSON.stringify(proxyReq.getHeaders())}\n`)
            }
          });
          proxy.on('proxyRes', (proxyRes) => {
            if (typeof process !== 'undefined' && process.stdout) {
              process.stdout.write(`✅ Proxy response: ${proxyRes.statusCode}\n`)
            }
            // Add CORS headers to response - removed unused parameters
            proxyRes.headers = {
              ...proxyRes.headers,
              'Access-Control-Allow-Origin': '*',
              'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
              'Access-Control-Allow-Headers': 'Content-Type, Authorization'
            }
          });
        },
      }
    }
  }
})