<template>
  <div class="page-wrap dashboard-page">
    <header class="dashboard-heading">
      <div>
        <div class="page-eyebrow"><span class="eyebrow-line"></span> OPÉRATIONS QUOTIDIENNES</div>
        <h1 class="page-title">Bonjour, {{ user?.name || 'Admin' }}</h1>
        <p class="page-subtitle">{{ todayLabel }}</p>
      </div>
      <div class="dashboard-actions">
        <form class="client-search" role="search" @submit.prevent="searchClients">
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4.5 4.5"/></svg>
          <input v-model="searchTerm" type="search" placeholder="Rechercher un client…" aria-label="Rechercher un client" />
          <button type="submit">Chercher</button>
        </form>
        <NuxtLink to="/clients?action=create" class="primary-btn add-client-link"><span aria-hidden="true">+</span> Ajouter un client</NuxtLink>
      </div>
    </header>

    <section class="dashboard-metrics" aria-label="Indicateurs clients">
      <NuxtLink :to="{ path: '/clients' }" class="panel metric-card">
        <span class="metric-label">TOTAL CLIENTS</span><span class="metric-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0M16 6a3 3 0 0 1 0 6M17 14a5 5 0 0 1 3.5 4"/></svg></span>
        <strong class="metric-value">{{ pending || error ? '—' : clients.length }}</strong><small>Fiches dans le répertoire</small>
      </NuxtLink>
      <NuxtLink :to="{ path: '/clients', query: { status: 'ACTIVE' } }" class="panel metric-card">
        <span class="metric-label">CLIENTS ACTIFS</span><span class="metric-icon green"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg></span>
        <strong class="metric-value">{{ pending || error ? '—' : activeCount }}</strong><small>Disponibles pour une réservation</small>
      </NuxtLink>
      <NuxtLink :to="{ path: '/clients', query: { status: 'LEAD' } }" class="panel metric-card">
        <span class="metric-label">PROSPECTS À SUIVRE</span><span class="metric-icon amber"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 8v5m0 3h.01"/><path d="M10.3 4.6 2.8 18a1.5 1.5 0 0 0 1.3 2.2h15.8a1.5 1.5 0 0 0 1.3-2.2L13.7 4.6a2 2 0 0 0-3.4 0Z"/></svg></span>
        <strong class="metric-value">{{ pending || error ? '—' : prospectCount }}</strong><small>À relancer</small>
      </NuxtLink>
      <NuxtLink :to="{ path: '/clients', query: { license: 'EXPIRED' } }" class="panel metric-card metric-expired">
        <span class="metric-label">PERMIS EXPIRÉS</span><span class="metric-icon red"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 8v5m0 3h.01"/><path d="M10.3 4.6 2.8 18a1.5 1.5 0 0 0 1.3 2.2h15.8a1.5 1.5 0 0 0 1.3-2.2L13.7 4.6a2 2 0 0 0-3.4 0Z"/></svg></span>
        <strong class="metric-value">{{ pending || error ? '—' : expiredLicenseCount }}</strong><small>À renouveler avant location</small>
      </NuxtLink>
    </section>

    <div class="dashboard-panels">
      <section class="panel action-panel">
        <div class="panel-heading"><div><h2>À traiter</h2><p>Les points à vérifier aujourd’hui.</p></div><span class="today-chip">{{ todayShort }}</span></div>
        <div v-if="error" class="dashboard-error" role="alert">Impossible de charger les données clients.</div>
        <ul v-else class="todo-list">
          <li><NuxtLink :to="{ path: '/clients', query: { license: 'EXPIRED' } }" class="todo-link"><span class="todo-mark red-mark">!</span><span class="todo-copy"><strong>{{ pending || error ? '—' : expiredLicenseCount }} permis expiré{{ expiredLicenseCount > 1 ? 's' : '' }}</strong><small>Renouvellement nécessaire avant toute location</small></span><span class="todo-arrow">›</span></NuxtLink></li>
          <li><NuxtLink :to="{ path: '/clients', query: { license: 'SOON' } }" class="todo-link"><span class="todo-mark amber-mark">!</span><span class="todo-copy"><strong>{{ pending || error ? '—' : expiringSoonCount }} permis expire{{ expiringSoonCount > 1 ? 'nt' : '' }} dans 30 jours</strong><small>{{ expiringSoonCount === 1 ? 'Contacter le client concerné' : 'Contacter les clients concernés' }}</small></span><span class="todo-arrow">›</span></NuxtLink></li>
          <li><NuxtLink :to="{ path: '/clients', query: { status: 'LEAD' } }" class="todo-link"><span class="todo-mark blue-mark">↗</span><span class="todo-copy"><strong>{{ pending || error ? '—' : prospectCount }} prospect{{ prospectCount > 1 ? 's' : '' }} à suivre</strong><small>Reprendre contact et faire le point</small></span><span class="todo-arrow">›</span></NuxtLink></li>
        </ul>
      </section>

      <section class="panel recent-panel">
        <div class="panel-heading"><div><h2>Clients récents</h2><p>Les cinq dernières fiches ajoutées.</p></div><NuxtLink to="/clients" class="text-link">Voir tout <span aria-hidden="true">→</span></NuxtLink></div>
        <p v-if="error" class="dashboard-error" role="alert">Impossible de charger les clients récents.</p>
        <ul v-else-if="recentClients.length" class="recent-list">
          <li v-for="client in recentClients" :key="client.id"><NuxtLink :to="{ path: '/clients', query: { search: client.name } }" class="recent-client"><span class="recent-avatar" :style="{ background: avatarColor(client.name) }">{{ initials(client.name) }}</span><span class="recent-copy"><strong>{{ client.name }}</strong><small>{{ client.email || client.phone || displayType(client.clientType) }}</small></span><time :datetime="client.createdAt">{{ formatDate(client.createdAt) }}</time></NuxtLink></li>
        </ul>
        <p v-else-if="!pending" class="recent-empty">Aucun client enregistré pour le moment.</p>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
interface DashboardClient {
  id: string
  name: string
  email: string | null
  phone: string | null
  clientType: string | null
  clientStatus: string | null
  licenseExpiryDate: string | null
  createdAt: string
}

const { public: { appName } } = useRuntimeConfig()
useHead({ title: `Tableau de bord | ${appName || 'Gaou Car'}` })
const { user } = useUserSession()
const { data: clientsData, pending, error } = await useFetch<DashboardClient[]>('/api/clients', {
  server: false,
  default: () => [],
})
const searchTerm = ref('')
const clients = computed(() => clientsData.value ?? [])
const activeCount = computed(() => clients.value.filter((client) => client.clientStatus?.toUpperCase() === 'ACTIVE' && licenseState(client.licenseExpiryDate) !== 'expired').length)
const prospectCount = computed(() => clients.value.filter((client) => client.clientStatus?.toUpperCase() === 'LEAD').length)
const expiredLicenseCount = computed(() => clients.value.filter((client) => licenseState(client.licenseExpiryDate) === 'expired').length)
const expiringSoonCount = computed(() => clients.value.filter((client) => licenseState(client.licenseExpiryDate) === 'soon').length)
const recentClients = computed(() => [...clients.value].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 5))
const todayLabel = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'full', timeZone: 'Africa/Casablanca' }).format(new Date())
const todayShort = new Intl.DateTimeFormat('fr-FR', { day: '2-digit', month: 'short', timeZone: 'Africa/Casablanca' }).format(new Date())

function searchClients() {
  const search = searchTerm.value.trim()
  if (search) return navigateTo({ path: '/clients', query: { search } })
  return navigateTo('/clients')
}
function licenseState(value: string | null) {
  if (!value) return 'unknown'
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (!match) return 'unknown'
  const parts = new Intl.DateTimeFormat('en', { timeZone: 'Africa/Casablanca', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date())
  const getPart = (type: string) => parts.find((part) => part.type === type)?.value ?? ''
  const today = `${getPart('year')}-${getPart('month')}-${getPart('day')}`
  const toDay = (day: string) => {
    const [year, month, date] = day.split('-').map(Number)
    return Date.UTC(year, month - 1, date)
  }
  const days = Math.round((toDay(match[0]) - toDay(today)) / 86_400_000)
  if (days < 0) return 'expired'
  if (days <= 30) return 'soon'
  return 'valid'
}
function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join('') || '—'
}
function avatarColor(name: string) {
  const colors = ['#fff3cc', '#f3eee5', '#e9eef5', '#f4e9e8', '#eeeafa', '#e7f1f1']
  return colors[[...name].reduce((sum, char) => sum + char.charCodeAt(0), 0) % colors.length]
}
function displayType(type: string | null) {
  if (type === 'Corporate') return 'Entreprise'
  if (type === 'Individual') return 'Particulier'
  return 'Client'
}
function formatDate(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat('fr-FR', { day: '2-digit', month: 'short', timeZone: 'Africa/Casablanca' }).format(date)
}
</script>

<style scoped>
.dashboard-heading{display:flex;justify-content:space-between;align-items:flex-end;gap:20px}.dashboard-heading .page-title{margin-top:8px}.dashboard-actions{display:flex;align-items:center;gap:10px}.add-client-link{white-space:nowrap}.add-client-link>span{font-size:18px;line-height:1}.client-search{height:38px;width:320px;display:flex;align-items:center;gap:8px;padding:0 8px 0 11px;border:1px solid #86948b;border-radius:7px;background:#fff}.client-search svg{width:15px;height:15px;fill:none;stroke:#5f6e65;stroke-width:1.7;stroke-linecap:round;flex:none}.client-search input{width:100%;min-width:0;border:0;outline:0;background:transparent;font-size:13px;color:#1f2b24}.client-search input::placeholder{color:#5f6e65}.client-search button{height:27px;padding:0 9px;border:0;border-radius:5px;background:#f5f7f5;color:#3f4d44;font-size:12px;font-weight:600}.client-search button:hover{background:#fff3cc;color:#8f6500}
.dashboard-metrics{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:13px;margin:25px 0 24px}.metric-card{position:relative;min-height:132px;display:grid;align-content:start;gap:8px;padding:17px 18px;transition:border-color .15s,box-shadow .15s}.metric-card:hover{border-color:#d8bf70;box-shadow:0 5px 16px #1b352510}.metric-label{color:#5f6e65;font-size:12px;font-weight:700;letter-spacing:.7px}.metric-icon{position:absolute;top:15px;right:16px;width:28px;height:28px;display:grid;place-items:center;border-radius:8px;background:#f1f3f2;color:#5f6e65}.metric-icon svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}.metric-icon.green{background:#e8f4ea;color:#287a3f}.metric-icon.amber{background:#fff3df;color:#a85d00}.metric-icon.red{background:#fff0ee;color:#b74338}.metric-value{margin-top:2px;color:#26372d;font:700 28px Manrope,sans-serif;line-height:1.1}.metric-card small{color:#5f6e65;font-size:13px}
.dashboard-panels{display:grid;grid-template-columns:minmax(0,1.08fr) minmax(0,.92fr);gap:15px;align-items:start}.action-panel,.recent-panel{min-width:0;padding:19px 20px}.panel-heading{display:flex;align-items:center;justify-content:space-between;gap:12px;padding-bottom:12px;border-bottom:1px solid #edf0ed}.panel-heading h2{margin:0 0 4px;color:#2d3d33;font:700 16px Manrope,sans-serif}.panel-heading p{margin:0;color:#5f6e65;font-size:13px}.today-chip{padding:5px 8px;border-radius:20px;background:#fff3cc;color:#8f6500;font-size:12px;font-weight:700}.todo-list,.recent-list{list-style:none;margin:0;padding:0}.todo-list li,.recent-list li{border-bottom:1px solid #f0f2f0}.todo-list li:last-child,.recent-list li:last-child{border-bottom:0}.todo-link{min-height:75px;display:flex;align-items:center;gap:11px}.todo-link:hover .todo-arrow{color:#8f6500;transform:translateX(2px)}.todo-mark{width:29px;height:29px;flex:none;display:grid;place-items:center;border-radius:8px;font-size:15px;font-weight:700}.red-mark{background:#fff0ee;color:#b74338}.amber-mark{background:#fff3df;color:#a85d00}.blue-mark{background:#eef3fa;color:#496b91}.todo-copy{flex:1;display:grid;gap:4px}.todo-copy strong{color:#36473c;font-size:14px;font-weight:600}.todo-copy small{color:#5f6e65;font-size:13px}.todo-arrow{color:#5f6e65;font-size:21px;transition:transform .15s}.text-link{min-height:44px;display:inline-flex;align-items:center;padding:0;color:#8f6500;font-size:13px;font-weight:700;text-decoration:underline;text-underline-offset:3px;white-space:nowrap}.recent-client{min-height:61px;display:flex;align-items:center;gap:10px}.recent-client:hover .recent-copy strong{color:#8f6500}.recent-avatar{width:31px;height:31px;flex:none;display:grid;place-items:center;border-radius:9px;color:#735100;font-size:12px;font-weight:700}.recent-copy{min-width:0;flex:1;display:grid;gap:4px}.recent-copy strong{overflow:hidden;color:#34463a;font-size:14px;font-weight:600;text-overflow:ellipsis;white-space:nowrap}.recent-copy small{overflow:hidden;color:#5f6e65;font-size:13px;text-overflow:ellipsis;white-space:nowrap}.recent-client time{color:#5f6e65;font-size:13px;white-space:nowrap}.recent-empty,.dashboard-error{padding:22px 0;color:#5f6e65;font-size:13px}.dashboard-error{color:#a13d32}
@media(max-width:1100px){.dashboard-metrics{grid-template-columns:repeat(2,minmax(0,1fr))}.dashboard-panels{grid-template-columns:1fr}}@media(max-width:720px){.dashboard-heading{align-items:flex-start;flex-direction:column}.dashboard-actions{width:100%;justify-items:stretch}.client-search{width:100%}}@media(max-width:430px){.dashboard-metrics{gap:8px}.metric-card{min-height:125px;padding:14px}.metric-icon{top:12px;right:12px;width:25px;height:25px}.metric-label{max-width:110px;font-size:9px}.metric-value{font-size:25px}.action-panel,.recent-panel{padding:15px}.todo-copy small{line-height:1.45}}
</style>
