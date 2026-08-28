// Environment configuration
// Check all possible ways to access the API token
const viteToken = import.meta.env?.VITE_REPLICATE_API_TOKEN
const envToken = (globalThis as any)?.process?.env?.VITE_REPLICATE_API_TOKEN

console.log('🔍 Environment variable debugging:', {
  viteToken: viteToken ? `${viteToken.substring(0, 10)}...` : 'undefined',
  envToken: envToken ? `${envToken.substring(0, 10)}...` : 'undefined',
  allViteEnvVars: Object.keys(import.meta.env).filter(key => key.includes('TOKEN')),
  mode: import.meta.env.MODE,
  dev: import.meta.env.DEV,
})

// Use the available token
let replicateApiToken = viteToken || envToken || ''

export const config = {
  replicateApiToken: replicateApiToken as string,
  defaultModel: (import.meta.env?.VITE_DEFAULT_MODEL || 'nano-banana') as string,
  maxImageSize: parseInt(import.meta.env?.VITE_MAX_IMAGE_SIZE || '10485760'), // 10MB default
  enableAnalytics: (import.meta.env?.VITE_ENABLE_ANALYTICS === 'true'),
  appVersion: (import.meta.env?.VITE_APP_VERSION || '1.0.0') as string,
}

// Debug logging
console.log('🔧 Environment config loaded:', {
  hasApiToken: !!config.replicateApiToken,
  tokenLength: config.replicateApiToken?.length || 0,
  tokenPrefix: config.replicateApiToken?.substring(0, 10) || 'none',
  defaultModel: config.defaultModel,
  isDev: import.meta.env.DEV,
  mode: import.meta.env.MODE,
  allEnvVars: Object.keys(import.meta.env).filter(key => key.startsWith('VITE_')),
})
