<template>
  <div v-if="!isAuthPage" class="app-shell">
    <aside class="sidebar">
      <NuxtLink to="/" class="brand" :aria-label="`Accueil ${appName}`">
        <img class="brand-logo" :src="appLogo" :alt="appName" />
      </NuxtLink>
      <div class="nav-label">ESPACE DE TRAVAIL</div>
      <nav class="main-nav" aria-label="Navigation principale">
        <NuxtLink to="/" class="nav-link"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/></svg><span>Tableau de bord</span></NuxtLink>
        <NuxtLink to="/clients" class="nav-link" @click="clickClientsTab"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3.25"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0M16 5.5a3.25 3.25 0 0 1 0 6.25M17 14a5 5 0 0 1 3.5 4.75"/></svg><span>Clients</span></NuxtLink>
        <NuxtLink v-if="user?.role === 'ADMIN'" to="/managers" class="nav-link" @click="clickManagersTab"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0M17 8v6m-3-3h6"/></svg><span>Équipe</span></NuxtLink>
      </nav>
      <div class="sidebar-bottom">
        <div class="profile-row"><span class="profile-avatar">{{ user?.name?.slice(0, 1).toUpperCase() }}</span><span class="profile-copy"><strong>{{ user?.name }}</strong><small>{{ roleLabel }}</small></span><button class="profile-menu" type="button" title="Se déconnecter" aria-label="Se déconnecter" @click="logout"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg></button></div>
      </div>
    </aside>
    <main class="main-area">
      <header class="topbar"><div class="breadcrumb"><span>Espace de travail</span><span class="crumb-divider">/</span><strong>{{ route.path === '/clients' ? 'Clients' : route.path === '/managers' ? 'Équipe' : 'Tableau de bord' }}</strong></div></header>
      <NuxtPage />
    </main>
  </div>
  <NuxtPage v-else />
</template>

<script setup lang="ts">
const { public: { appName, appLogo } } = useRuntimeConfig()
useHead({ htmlAttrs: { lang: 'fr' } })
const route = useRoute()
const clientsRefreshRequest = useState('clients-refresh-request', () => 0)
const managersRefreshRequest = useState('managers-refresh-request', () => 0)
const { user, clear } = useUserSession()
const isAuthPage = computed(() => ['/login', '/forgot-password', '/activate', '/reset-password'].includes(route.path))
const roleLabel = computed(() => ({ ADMIN: 'Administrateur', MANAGER: 'Responsable', EMPLOYEE: 'Employé' }[String(user.value?.role)] || ''))
function clickClientsTab() {
  clientsRefreshRequest.value += 1
}
function clickManagersTab() {
  managersRefreshRequest.value += 1
}
async function logout() {
  await $fetch('/api/auth/logout', { method: 'POST' })
  await clear()
  await navigateTo('/login')
}
</script>

<style>
@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Manrope:wght@400;500;600;700;800&display=swap');
*,*::before,*::after{box-sizing:border-box}
html,body,#__nuxt{min-height:100%;margin:0}
body{background:#f7f9f7;color:#26372d;font-family:'DM Sans',sans-serif;font-size:14px;-webkit-font-smoothing:antialiased}
button,input,select,textarea{font:inherit}
a{color:inherit;text-decoration:none}
button{cursor:pointer}
.app-shell{min-height:100vh}
.sidebar{position:fixed;inset:0 auto 0 0;z-index:5;width:236px;display:flex;flex-direction:column;padding:25px 16px 15px;background:#fff;border-right:1px solid #e9eeea}
.brand{display:flex;align-items:center;min-height:65px;padding:0 10px 20px}
.nav-label{margin:20px 10px 10px;color:#a0aaa3;font-size:10px;font-weight:700;letter-spacing:1px}
.main-nav{display:grid;gap:5px}
.nav-link{height:42px;display:flex;align-items:center;gap:10px;padding:0 11px;border-radius:7px;color:#69766e;font-size:13px;font-weight:500}
.nav-link:hover,.nav-link.router-link-exact-active{background:#fff3cc;color:#8f6500}
.nav-link svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
.nav-count{margin-left:auto;color:#85958a;font-size:10px}
.sidebar-bottom{margin-top:auto}
.location-card{display:flex;align-items:center;gap:9px;padding:11px 9px;margin-bottom:12px;border:1px solid #edf0ed;border-radius:8px}
.location-card>div,.profile-copy{display:grid;gap:3px;flex:1}.location-card strong,.profile-copy strong{font-size:12px;font-weight:600}.location-card small,.profile-copy small{color:#5f6e65;font-size:12px}.location-card>svg{width:15px;fill:none;stroke:#849087;stroke-width:1.7}.location-dot{width:7px;height:7px;border-radius:50%;background:#d49a00}
.profile-row{display:flex;align-items:center;gap:9px;padding:10px 4px 2px;border-top:1px solid #edf0ed}.profile-avatar,.topbar-avatar{width:31px;height:31px;display:grid;place-items:center;border-radius:50%;background:#fff3cc;color:#8f6500;font-size:12px;font-weight:700}.profile-menu{min-width:44px;min-height:44px;display:grid;place-items:center;border-radius:7px;color:#5f6e65;font-size:16px}.profile-menu:hover{background:#f5f7f5;color:#1f2b24}
.main-area{min-height:100vh;margin-left:236px}
.topbar{height:61px;display:flex;align-items:center;justify-content:space-between;padding:0 34px;background:#fff;border-bottom:1px solid #edf0ed}
.breadcrumb{display:flex;align-items:center;gap:9px;color:#5f6e65;font-size:11px}.breadcrumb strong{color:#46554b;font-weight:600}.crumb-divider{color:#c0c8c2}.topbar-right{display:flex;align-items:center;gap:12px}.today-label{color:#89958d;font-size:9px;font-weight:700;letter-spacing:.7px}.topbar-avatar{width:29px;height:29px}
.page-wrap{max-width:1440px;margin:0 auto;padding:34px}
.page-eyebrow{display:flex;align-items:center;gap:8px;color:#8e6a00;font-size:10px;font-weight:700;letter-spacing:1px}.eyebrow-line{width:17px;height:1px;background:#c28a00}
.page-title{margin:9px 0 5px;color:#26372d;font:700 27px Manrope,sans-serif;letter-spacing:-.7px}.page-subtitle{margin:0;color:#87938b;font-size:12px;line-height:1.6}
.panel{background:#fff;border:1px solid #e9eeea;border-radius:10px;box-shadow:0 2px 8px #1b352507}
.table-scroll{width:100%;overflow-x:auto}.data-table{width:100%;border-collapse:collapse;text-align:left;white-space:nowrap}.data-table th{height:38px;padding:0 12px;background:#fafbfa;color:#87938b;border-top:1px solid #f0f2f0;border-bottom:1px solid #edf0ed;font-size:9px;font-weight:700;letter-spacing:.55px}.data-table td{height:54px;padding:7px 12px;border-bottom:1px solid #f0f2f0;color:#526158;font-size:11px}.data-table tbody tr:last-child td{border-bottom:0}.data-table th:first-child,.data-table td:first-child{padding-left:17px}
.primary-btn,.secondary-btn{display:inline-flex;align-items:center;justify-content:center;gap:7px;border-radius:7px;font-size:12px;font-weight:600;transition:background .15s,border-color .15s}
.primary-btn{min-height:36px;padding:0 13px;border:1px solid #8f6500;background:#8f6500;color:#fff}.primary-btn:hover{background:#735100}.secondary-btn{min-height:33px;padding:0 11px;border:1px solid #dfe7e1;background:#fff;color:#53645a}.secondary-btn:hover{background:#f5f8f5}
@media(max-width:800px){.sidebar{width:190px}.main-area{margin-left:190px}.page-wrap{padding:26px 20px}.topbar{padding:0 20px}}
@media(max-width:600px){.sidebar{position:static;width:auto;height:auto;padding:10px 14px;border-right:0;border-bottom:1px solid #e9eeea}.brand{min-height:0;padding:0 5px 8px}.brand-logo{width:115px}.nav-label,.sidebar-bottom{display:none}.main-nav{display:flex;overflow-x:auto}.nav-link{flex:none;height:36px}.main-area{margin-left:0}.topbar{height:48px;padding:0 15px}.today-label{display:none}.page-wrap{padding:23px 15px}}
/* Readability scale */
body{font-size:15px}
.nav-link{font-size:14px}.nav-label,.today-label{font-size:12px;color:#5f6e65}
.breadcrumb{font-size:12px}.page-eyebrow{font-size:11px}.page-title{font-size:30px}.page-subtitle{font-size:14px;color:#5f6e65}
.data-table th{font-size:11px}.data-table td{font-size:13px}
.app-shell .client-name strong,.app-shell .contact-cell span,.app-shell .member strong{font-size:14px!important}
.app-shell .client-name small,.app-shell .contact-cell small,.app-shell .member small{font-size:12px!important}
.app-shell .status-pill,.app-shell .status{font-size:12px!important}
.app-shell .table-footer,.app-shell .stat-meta,.app-shell .directory-toolbar p,.app-shell .section-heading p{font-size:12px!important}
.app-shell .directory-toolbar h2,.app-shell .table-heading h2{font-size:17px!important}
.app-shell .modal-head h2{font-size:19px}.app-shell .modal-head p{font-size:13px}.app-shell .form-label{font-size:13px}.app-shell .form-control{font-size:14px}
.app-shell .auth-card label{font-size:14px}.app-shell .auth-card input,.app-shell .auth-card .field{font-size:15px}
.profile-menu{border:0;background:transparent;cursor:pointer}
.brand-logo{display:block;width:150px;height:auto;max-height:74px;object-fit:contain}@media(max-width:650px){.brand-logo{width:118px;max-height:58px}}
</style>
