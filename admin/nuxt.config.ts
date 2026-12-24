// https://nuxt.com/docs/api/configuration/nuxt-config
const migrateCssDevSourcemap = {
  name: 'migrate-css-dev-sourcemap-option',
  config(config: import('vite').UserConfig) {
    const cssSourcemap = config.css?.devSourcemap
    if (cssSourcemap === undefined) return

    if (config.css) delete config.css.devSourcemap

    const currentSourcemap = config.dev?.sourcemap
    const sourcemap = typeof currentSourcemap === 'object'
      ? { ...currentSourcemap }
      : currentSourcemap === undefined
        ? {}
        : { js: currentSourcemap }

    config.dev = {
      ...config.dev,
      sourcemap: { ...sourcemap, css: cssSourcemap },
    }
  },
}

export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },
  app: {
    head: {
      meta: [{ name: 'robots', content: 'noindex, nofollow' }],
    },
  },
  routeRules: {
    '/**': { headers: { 'X-Robots-Tag': 'noindex, nofollow' } },
  },
  modules: ['nuxt-auth-utils'],
  vite: { plugins: [migrateCssDevSourcemap] },
  runtimeConfig: {
    zohoUser: '',
    zohoPass: '',
    appUrl: '',
    session: { maxAge: 60 * 60 * 12 },
    public: {
      appName: '',
      appLogo: '',
    },
  },
})
