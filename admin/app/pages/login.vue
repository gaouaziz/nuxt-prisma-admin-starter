<template>
  <main class="auth-page">
    <form class="auth-card" @submit.prevent="login">
      <img class="brand-logo" :src="appLogo" :alt="appName" />
      <p class="eyebrow">ESPACE PROFESSIONNEL</p>
      <h1>Connexion</h1>
      <p class="intro">Connectez-vous à votre espace de gestion.</p>
      <label>Adresse e-mail<input v-model="email" class="field" type="email" autocomplete="email" placeholder="nom@exemple.com" required /></label>
      <label>Mot de passe<div class="password-field"><input v-model="password" class="field" :type="showPassword ? 'text' : 'password'" autocomplete="current-password" placeholder="••••••••" required /><button class="password-toggle" type="button" :aria-label="showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'" :aria-pressed="showPassword" @click="showPassword = !showPassword"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12s3.4-6 9.5-6 9.5 6 9.5 6-3.4 6-9.5 6-9.5-6-9.5-6Z"/><circle cx="12" cy="12" r="2.7"/><path v-if="showPassword" d="m4 4 16 16"/></svg></button></div></label>
      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <button class="primary" :disabled="loading"><span v-if="loading" class="button-spinner" aria-hidden="true"></span>{{ loading ? 'Connexion…' : 'Se connecter' }}</button>
      <NuxtLink class="forgot-link" to="/forgot-password">Mot de passe oublié ?</NuxtLink>
    </form>
    <p class="auth-footer">© 2026 {{ appName }}</p>
  </main>
</template>

<script setup lang="ts">
const { public: { appName, appLogo } } = useRuntimeConfig()
const email = ref('')
const password = ref('')
const error = ref('')
const loading = ref(false)
const showPassword = ref(false)
const { fetch: fetchSession } = useUserSession()
async function login() {
  loading.value = true
  error.value = ''
  try {
    await $fetch('/api/auth/login', { method: 'POST', body: { email: email.value, password: password.value } })
    await fetchSession()
    await navigateTo('/')
  } catch (cause: unknown) {
    const requestError = cause as { statusCode?: number; statusMessage?: string; data?: { statusCode?: number; statusMessage?: string } }
    error.value = requestError.statusCode === 401 || requestError.data?.statusCode === 401
      ? 'E-mail ou mot de passe incorrect.'
      : requestError.data?.statusMessage || requestError.statusMessage || 'Connexion impossible. Veuillez réessayer.'
  } finally { loading.value = false }
}
</script>

<style scoped>
.auth-page{min-height:100vh;display:grid;place-content:center;justify-items:center;gap:16px;padding:24px;background:radial-gradient(ellipse at 50% 38%,#fff9e8 0,#f8f7f1 48%,#f3f6f3 100%)}.auth-card{width:min(100%,420px);display:grid;gap:15px;padding:34px;background:#ffffffed;border:1px solid #e8ece9;border-radius:14px;box-shadow:0 16px 48px #1b352516}.auth-card .brand-logo{width:175px;max-height:75px;object-fit:contain;margin:0 auto 4px}.eyebrow{margin:0;color:#b78300;font-size:11px;font-weight:700;letter-spacing:1px}.auth-card h1{margin:0;font:700 29px Manrope,sans-serif}.intro{margin:-8px 0 4px;color:#7e8b83;font-size:14px}.auth-card label{display:grid;gap:7px;color:#536158;font-size:13px;font-weight:600}.field{width:100%;height:42px;border:1px solid #dfe6e1;border-radius:7px;padding:0 11px;font:inherit;outline:none}.field:focus{border-color:#c28a00;box-shadow:0 0 0 3px #b7830018}.field::placeholder{color:#a5aea8}.password-field{position:relative}.password-field .field{padding-right:44px}.password-toggle{position:absolute;top:0;right:0;width:42px;height:42px;display:grid;place-items:center;border:0;background:transparent;color:#77857c}.password-toggle:hover{color:#a87500}.password-toggle svg{width:19px;height:19px;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}.primary{height:42px;display:flex;align-items:center;justify-content:center;gap:9px;border:0;border-radius:7px;background:#b78300;color:#fff;font-weight:700}.primary:hover:not(:disabled){background:#986d00}.primary:disabled{opacity:.75;cursor:wait}.button-spinner{width:15px;height:15px;border:2px solid #ffffff70;border-top-color:#fff;border-radius:50%;animation:spin .7s linear infinite}@keyframes spin{to{transform:rotate(360deg)}}.forgot-link{color:#9a6e00;text-align:center;text-decoration:underline;text-underline-offset:3px;font-size:13px}.forgot-link:hover{color:#775300}.error{margin:0;padding:10px;border-radius:7px;background:#fff1ef;color:#a13d32;font-size:13px;line-height:1.45}.auth-footer{margin:0;color:#87938b;font-size:12px}
</style>
