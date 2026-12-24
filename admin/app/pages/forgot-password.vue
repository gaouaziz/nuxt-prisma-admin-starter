<template>
  <main class="auth-page">
    <div v-if="sent" class="auth-card">
      <img :src="appLogo" :alt="appName" />
      <h1 ref="confirmationHeading" tabindex="-1">Vérifiez votre boîte e-mail</h1>
      <p id="reset-status" role="status" aria-live="polite" :class="error ? 'error' : 'notice'">
        {{ error || 'Si un compte existe pour cette adresse, vous recevrez un lien. Pensez à vérifier vos spams.' }}
      </p>
      <button class="primary" type="button" :disabled="loading" @click="submit">
        {{ loading ? 'Envoi…' : 'Renvoyer le lien' }}
      </button>
      <button class="secondary-link" type="button" @click="sent = false; error = ''">
        Modifier l’adresse e-mail
      </button>
      <NuxtLink class="back-link" to="/login">Retour à la connexion</NuxtLink>
    </div>

    <form v-else class="auth-card" @submit.prevent="submit">
      <img :src="appLogo" :alt="appName" />
      <h1>Mot de passe oublié</h1>
      <p class="auth-intro">
        Indiquez votre adresse e-mail. Nous vous enverrons un lien pour choisir un nouveau mot de passe.
      </p>

      <p id="reset-status" role="status" aria-live="polite" :class="error ? 'error' : 'sr-status'">
        {{ error }}
      </p>

      <div class="field-group">
        <label for="reset-email">Adresse e-mail</label>
        <input
          id="reset-email"
          v-model="email"
          class="field"
          type="email"
          autocomplete="email"
          required
        />
      </div>

      <button class="primary" :disabled="loading">
        {{ loading ? 'Envoi…' : 'Envoyer le lien' }}
      </button>
      <NuxtLink class="back-link" to="/login">Retour à la connexion</NuxtLink>
    </form>
  </main>
</template>

<script setup lang="ts">
const { public: { appName, appLogo } } = useRuntimeConfig()
useHead({
  title: `Mot de passe oublié – ${appName || 'Admin'}`,
  htmlAttrs: { lang: 'fr' },
})

const email = ref('')
const sent = ref(false)
const error = ref('')
const loading = ref(false)
const confirmationHeading = ref<HTMLHeadingElement | null>(null)

async function submit() {
  if (loading.value) return
  loading.value = true
  error.value = ''
  try {
    await $fetch('/api/auth/password-reset/request', {
      method: 'POST',
      body: { email: email.value },
    })
    sent.value = true
    await nextTick()
    confirmationHeading.value?.focus()
  } catch {
    error.value = 'Impossible d’envoyer le lien pour le moment.'
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.auth-page {
  min-height: 100vh;
  display: grid;
  place-items: center;
  padding: 24px;
  background: #f5f7f5;
}
.auth-card {
  width: min(100%, 420px);
  display: grid;
  gap: 15px;
  padding: 34px;
  background: #fff;
  border: 1px solid #e8ece9;
  border-radius: 14px;
}
.auth-card img {
  width: 160px;
  max-height: 80px;
  object-fit: contain;
}
.auth-card h1 {
  margin: 0;
  font: 700 26px Manrope, sans-serif;
  color: #1f2b24;
}
.auth-intro {
  margin: 0 0 6px;
  color: #5f6e65;
  font-size: 14px;
  line-height: 1.5;
}
.field-group {
  display: grid;
  gap: 7px;
}
.auth-card label {
  color: #3f4d44;
  font-size: 13px;
  font-weight: 600;
}
.field {
  width: 100%;
  height: 46px;
  border: 1px solid #86948b;
  border-radius: 7px;
  padding: 0 12px;
  font: inherit;
  font-size: 16px;
  color: #1f2b24;
  background: #fff;
}
.primary {
  min-height: 46px;
  border: 0;
  border-radius: 7px;
  background: #8f6500;
  color: #fff;
  font: inherit;
  font-size: 15px;
  font-weight: 700;
  cursor: pointer;
}
.primary:disabled {
  opacity: 0.7;
  cursor: wait;
}
.secondary-link {
  min-height: 44px;
  border: 1px solid #86948b;
  border-radius: 7px;
  background: #fff;
  color: #3f4d44;
  font: inherit;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
}
.back-link {
  min-height: 44px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: #8f6500;
  font-size: 14px;
  font-weight: 600;
  text-decoration: none;
}
.back-link:hover {
  text-decoration: underline;
}
.sr-status {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
}
.error {
  margin: 0;
  padding: 10px 12px;
  border-radius: 7px;
  background: #fff1ef;
  color: #a13d32;
  font-size: 13px;
}
.notice {
  margin: 0;
  padding: 12px;
  border-radius: 7px;
  background: #fff3cc;
  color: #704f00;
  font-size: 14px;
  line-height: 1.5;
}
</style>
