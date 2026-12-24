<template>
  <main class="auth-page">
    <div v-if="!hasToken" class="auth-card">
      <img :src="appLogo" :alt="appName" />
      <h1>Lien expiré</h1>
      <p class="auth-intro">Ce lien de réinitialisation est manquant ou a expiré. Demandez un nouveau lien pour continuer.</p>
      <NuxtLink class="primary link-btn" to="/forgot-password">Demander un nouveau lien</NuxtLink>
      <NuxtLink class="back-link" to="/login">Retour à la connexion</NuxtLink>
    </div>

    <form v-else class="auth-card" @submit.prevent="submit">
      <img :src="appLogo" :alt="appName" />
      <h1>Nouveau mot de passe</h1>
      <p class="auth-intro">Choisissez un nouveau mot de passe pour sécuriser votre compte.</p>

      <p v-if="message" class="notice" role="status" aria-live="polite">{{ message }}</p>
      <p v-if="error" class="error" role="alert" aria-live="assertive">{{ error }}</p>

      <div class="field-group">
        <label for="new-password">Nouveau mot de passe</label>
        <div class="field-wrap">
          <input
            id="new-password"
            v-model="password"
            class="field"
            :type="showPassword ? 'text' : 'password'"
            autocomplete="new-password"
            aria-describedby="password-rule"
            minlength="12"
            required
          />
          <button
            class="toggle-btn"
            type="button"
            :aria-label="showPassword ? 'Masquer le nouveau mot de passe' : 'Afficher le nouveau mot de passe'"
            @click="showPassword = !showPassword"
          >
            {{ showPassword ? 'Masquer' : 'Afficher' }}
          </button>
        </div>
        <p id="password-rule" class="field-hint" :class="{ valid: password.length >= 12 }">
          {{ password.length >= 12 ? '✓ 12 caractères minimum' : '12 caractères minimum' }}
        </p>
      </div>

      <div class="field-group">
        <label for="confirm-password">Confirmer le mot de passe</label>
        <div class="field-wrap">
          <input
            id="confirm-password"
            v-model="confirmation"
            class="field"
            :type="showConfirmation ? 'text' : 'password'"
            autocomplete="new-password"
            aria-describedby="password-match"
            minlength="12"
            required
          />
          <button
            class="toggle-btn"
            type="button"
            :aria-label="showConfirmation ? 'Masquer la confirmation' : 'Afficher la confirmation'"
            @click="showConfirmation = !showConfirmation"
          >
            {{ showConfirmation ? 'Masquer' : 'Afficher' }}
          </button>
        </div>
        <p
          id="password-match"
          class="field-hint"
          aria-live="polite"
          :class="{ valid: confirmation && passwordsMatch, invalid: confirmation && !passwordsMatch }"
        >
          {{ confirmation ? (passwordsMatch ? '✓ Les mots de passe correspondent' : 'Les mots de passe ne correspondent pas') : '' }}
        </p>
      </div>

      <button class="primary" :disabled="loading">
        {{ loading ? 'Enregistrement…' : 'Enregistrer le mot de passe' }}
      </button>
      <NuxtLink class="back-link" to="/login">Retour à la connexion</NuxtLink>
    </form>
  </main>
</template>

<script setup lang="ts">
const { public: { appName, appLogo } } = useRuntimeConfig()
useHead({
  title: `Nouveau mot de passe – ${appName || 'Admin'}`,
  htmlAttrs: { lang: 'fr' },
})

const route = useRoute()
const hasToken = computed(() => typeof route.query.token === 'string' && route.query.token.trim().length > 0)
const password = ref('')
const confirmation = ref('')
const showPassword = ref(false)
const showConfirmation = ref(false)
const error = ref('')
const message = ref('')
const loading = ref(false)
const passwordsMatch = computed(() => password.value.length > 0 && password.value === confirmation.value)

async function submit() {
  if (password.value !== confirmation.value) {
    error.value = 'Les mots de passe ne correspondent pas.'
    return
  }
  loading.value = true
  error.value = ''
  try {
    await $fetch('/api/auth/password-reset/complete', {
      method: 'POST',
      body: { token: route.query.token, password: password.value },
    })
    message.value = 'Mot de passe mis à jour.'
    setTimeout(() => navigateTo('/login'), 1200)
  } catch (cause: unknown) {
    const e = cause as { data?: { statusMessage?: string } }
    error.value = e.data?.statusMessage || 'Ce lien de réinitialisation ne fonctionne pas.'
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
.field-wrap {
  position: relative;
  display: flex;
  align-items: center;
}
.field {
  width: 100%;
  height: 46px;
  border: 1px solid #86948b;
  border-radius: 7px;
  padding: 0 84px 0 12px;
  font: inherit;
  font-size: 16px;
  color: #1f2b24;
  background: #fff;
}
.toggle-btn {
  position: absolute;
  right: 2px;
  min-height: 44px;
  padding: 0 12px;
  border: 0;
  border-radius: 5px;
  background: transparent;
  color: #5f6e65;
  font: inherit;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}
.toggle-btn:hover {
  background: #f1f4f2;
  color: #1f2b24;
}
.field-hint {
  margin: 0;
  min-height: 16px;
  font-size: 12px;
  font-weight: 500;
  color: #5f6e65;
}
.field-hint.valid {
  color: #287a3f;
}
.field-hint.invalid {
  color: #a13d32;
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
.link-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  text-decoration: none;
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
  padding: 10px 12px;
  border-radius: 7px;
  background: #fff3cc;
  color: #704f00;
  font-size: 13px;
}
</style>
