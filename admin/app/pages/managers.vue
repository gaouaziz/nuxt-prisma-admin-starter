<template>
  <div class="page-wrap">
    <div class="heading"><div><div class="page-eyebrow"><span class="eyebrow-line"></span> GESTION DES ACCÈS</div><h1 class="page-title">Équipe</h1><p class="page-subtitle">Gérez les comptes et les droits d’accès au back-office.</p></div></div>
    <p v-if="errorMessage" class="notice error" role="alert">{{ errorMessage }}</p>
    <section class="panel invite-panel"><div><h2>Inviter un membre</h2><p>Un lien d’activation sera envoyé par e-mail. Il expire après 48 heures.</p></div><form class="invite-form" @submit.prevent="invite"><label>Nom<input v-model="form.name" required maxlength="120" /></label><label>Adresse e-mail<input v-model="form.email" required type="email" /></label><label>Rôle<select v-model="form.role"><option value="MANAGER">Responsable</option><option value="EMPLOYEE">Employé</option><option value="ADMIN">Administrateur</option></select></label><button class="primary-btn" :disabled="saving">{{ saving ? 'Envoi…' : 'Envoyer l’invitation' }}</button></form></section>
    <section class="panel team-panel"><div class="table-heading"><div><h2>Comptes de l’équipe</h2><p>{{ managers?.length ?? 0 }} compte(s)</p></div><button class="secondary-btn" type="button" @click="refresh()">Actualiser</button></div><div v-if="pending" class="loading" role="status" aria-live="polite"><img src="/logo-gaou-car.png" alt="Chargement des comptes" /><span>Chargement des comptes…</span></div><div v-else class="table-scroll"><table class="data-table"><thead><tr><th>MEMBRE</th><th>RÔLE</th><th>ÉTAT</th><th>AJOUTÉ LE</th><th>ACTIONS</th></tr></thead><tbody><tr v-for="manager in managers" :key="manager.id"><td><div class="member"><strong>{{ manager.name }}</strong><small>{{ manager.email }}</small></div></td><td><select class="role-select" :value="manager.role" :disabled="manager.id === currentUser?.id" @change="changeRole(manager.id, $event)"><option value="ADMIN">Administrateur</option><option value="MANAGER">Responsable</option><option value="EMPLOYEE">Employé</option></select></td><td><span class="status" :class="manager.active && manager.verifiedAt ? 'active' : ''">{{ !manager.active ? 'Désactivé' : manager.verifiedAt ? 'Actif' : 'Invitation en attente' }}</span></td><td>{{ formatDate(manager.createdAt) }}</td><td><button v-if="manager.active && !manager.verifiedAt" class="action" type="button" @click="resendInvitation(manager.id)">Renvoyer l’invitation</button><button v-if="manager.id !== currentUser?.id" class="action" type="button" @click="toggleActive(manager)">{{ manager.active ? 'Désactiver' : 'Réactiver' }}</button></td></tr><tr v-if="!managers?.length"><td colspan="5" class="empty">Aucun compte dans l’équipe.</td></tr></tbody></table></div></section>
    <aside class="roles-note"><strong>Règles d’accès :</strong> les administrateurs gèrent les comptes et ont tous les droits. Les responsables peuvent gérer les clients et les documents. Les employés peuvent consulter, créer et modifier les clients et ajouter des documents.</aside>
  </div>
</template>

<script setup lang="ts">
interface ManagerRecord { id: string; name: string; email: string; role: 'ADMIN' | 'MANAGER' | 'EMPLOYEE'; active: boolean; verifiedAt: string | null; createdAt: string }
const { data: managers, pending, refresh } = await useFetch<ManagerRecord[]>('/api/managers')
const managersRefreshRequest = useState<number>('managers-refresh-request', () => 0)
const hasVisitedManagers = useState('managers-page-visited', () => false)
watch(managersRefreshRequest, () => { void refresh() })
onMounted(() => {
  if (hasVisitedManagers.value) void refresh()
  hasVisitedManagers.value = true
})
const { user: currentUser } = useUserSession()
const form = reactive({ name: '', email: '', role: 'EMPLOYEE' as ManagerRecord['role'] })
const saving = ref(false); const errorMessage = ref('')
async function invite() {
  saving.value = true; errorMessage.value = ''
  try { await $fetch('/api/managers', { method: 'POST', body: form }); form.name = ''; form.email = ''; form.role = 'EMPLOYEE'; await refresh() }
  catch (cause: unknown) { const e = cause as { data?: { statusMessage?: string } }; errorMessage.value = e.data?.statusMessage || 'Impossible d’envoyer l’invitation.' }
  finally { saving.value = false }
}
async function changeRole(id: string, event: Event) {
  const role = (event.target as HTMLSelectElement).value as ManagerRecord['role']; errorMessage.value = ''
  try { await $fetch(`/api/managers/${id}`, { method: 'PATCH', body: { role } }); await refresh() }
  catch (cause: unknown) { const e = cause as { data?: { statusMessage?: string } }; errorMessage.value = e.data?.statusMessage || 'Impossible de modifier le rôle.'; await refresh() }
}
async function toggleActive(manager: ManagerRecord) {
  errorMessage.value = ''
  try { await $fetch(`/api/managers/${manager.id}`, { method: 'PATCH', body: { active: !manager.active } }); await refresh() }
  catch (cause: unknown) { const e = cause as { data?: { statusMessage?: string } }; errorMessage.value = e.data?.statusMessage || 'Impossible de modifier le compte.' }
}
async function resendInvitation(id: string) {
  errorMessage.value = ''
  try { await $fetch(`/api/managers/${id}`, { method: 'PATCH', body: { resendInvite: true } }); await refresh() }
  catch (cause: unknown) { const e = cause as { data?: { statusMessage?: string } }; errorMessage.value = e.data?.statusMessage || 'Impossible de renvoyer l’invitation.' }
}
function formatDate(value: string) { return new Intl.DateTimeFormat('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(value)) }
</script>

<style scoped>
.team-panel .data-table{table-layout:auto}.team-panel .data-table th:nth-child(1){width:34%}.team-panel .data-table th:nth-child(2){width:20%}.team-panel .data-table th:nth-child(3){width:17%}.team-panel .data-table th:nth-child(4){width:16%}.team-panel .data-table th:nth-child(5){width:13%}.team-panel .data-table td{height:58px}.team-panel .data-table td:last-child{white-space:normal}.team-panel .data-table th:last-child{width:auto}.team-panel .role-select{min-width:145px}.team-panel .status{display:inline-flex;align-items:center;min-height:22px;padding:0 8px;border-radius:20px;background:#fff5e6;color:#a8752a;font-size:10px;font-weight:600;white-space:nowrap}.team-panel .status.active{background:#fff3cc;color:#a87500}.team-panel .action{display:inline-flex;align-items:center;min-height:28px;padding:0 7px;border-radius:5px;font-weight:600;white-space:nowrap}.team-panel .action:hover{background:#fff2f0;text-decoration:none}.team-panel .empty{padding:22px;color:#87938b;text-align:center}
.loading{min-height:220px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px}.loading img{width:min(190px,55vw);height:auto;object-fit:contain;animation:logo-pulse 1.1s ease-in-out infinite alternate}@keyframes logo-pulse{from{opacity:.48;transform:scale(.97)}to{opacity:1;transform:scale(1)}}
.heading{margin-bottom:23px}.invite-panel,.team-panel{padding:20px;margin-bottom:18px}.invite-panel h2,.table-heading h2{margin:0 0 4px;font:700 16px Manrope,sans-serif}.invite-panel p,.table-heading p{margin:0 0 18px;color:#87938b;font-size:12px}.invite-form{display:grid;grid-template-columns:1fr 1fr 170px auto;gap:11px;align-items:end}.invite-form label{display:grid;gap:6px;color:#66756c;font-size:12px;font-weight:600}.invite-form input,.invite-form select,.role-select{height:38px;padding:0 10px;border:1px solid #e3e9e4;border-radius:7px;background:#fff;font:inherit;color:#36473c}.invite-form button{height:38px;white-space:nowrap}.table-heading{display:flex;justify-content:space-between;align-items:center}.table-heading p{margin:0}.team-panel .table-scroll{margin:12px -20px -20px}.member{display:grid;gap:4px}.member strong{color:#2d3c33}.member small{font-size:11px;color:#89958d}.role-select{height:32px;font-size:12px}.role-select:disabled{opacity:.6}.status{font-size:12px;color:#8a7560}.status.active{color:#a87500}.action{border:0;background:transparent;color:#a13d32;font-size:12px}.action:hover{text-decoration:underline}.empty,.loading{text-align:center;padding:28px;color:#87938b}.roles-note{padding:14px 16px;border-radius:8px;background:#fff7e3;color:#64736a;font-size:12px;line-height:1.6}.roles-note strong{color:#304a38}.notice{padding:11px 14px;border-radius:8px;font-size:13px}.error{background:#fff1ef;color:#a13d32}.primary-btn:disabled{opacity:.6}@media(max-width:900px){.invite-form{grid-template-columns:1fr 1fr}.invite-form button{grid-column:1/-1}}@media(max-width:550px){.invite-panel,.team-panel{padding:15px}.invite-form{grid-template-columns:1fr}.invite-form button{grid-column:auto}.team-panel .table-scroll{margin:12px -15px -15px}.data-table th,.data-table td{padding:0 10px}}
</style>
