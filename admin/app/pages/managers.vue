<template>
  <div class="page-wrap managers-page">
    <header class="heading">
      <div>
        <div class="page-eyebrow"><span class="eyebrow-line"></span> GESTION DES ACCÈS</div>
        <h1 class="page-title">Équipe</h1>
        <p class="page-subtitle">Gérez les comptes et les droits d’accès au back-office.</p>
      </div>
      <div class="team-count"><span>{{ managers?.length ?? 0 }}</span> membre{{ managers?.length === 1 ? '' : 's' }}</div>
    </header>

    <div v-if="notice" class="notice" :class="notice.type" :role="notice.type === 'error' ? 'alert' : 'status'" aria-live="polite">
      <span>{{ notice.message }}</span><button type="button" aria-label="Fermer la notification" @click="notice = null">×</button>
    </div>

    <section class="panel invite-panel" aria-labelledby="invite-title">
      <div class="section-intro"><span class="section-icon" aria-hidden="true">+</span><div><h2 id="invite-title">Inviter un membre</h2><p>Un lien d’activation sera envoyé par e-mail. Il expire après 48 heures.</p></div></div>
      <form class="invite-form" @submit.prevent="invite">
        <label>Nom<input v-model.trim="form.name" required minlength="2" maxlength="120" autocomplete="name" placeholder="Ex. Samira El Amrani" /></label>
        <label>Adresse e-mail<input v-model.trim="form.email" required type="email" autocomplete="email" placeholder="nom@exemple.ma" /></label>
        <label>Rôle<select v-model="form.role"><option value="MANAGER">Responsable</option><option value="EMPLOYEE">Employé</option><option value="ADMIN">Administrateur</option></select></label>
        <button class="primary-btn" :disabled="saving"><span aria-hidden="true">{{ saving ? '…' : '↗' }}</span>{{ saving ? 'Envoi…' : 'Envoyer l’invitation' }}</button>
      </form>
      <p class="role-hint"><strong>{{ roleLabel(form.role) }} :</strong> {{ roleDescription(form.role) }}</p>
    </section>

    <section class="panel team-panel" aria-labelledby="team-title">
      <div class="table-heading"><div><h2 id="team-title">Comptes de l’équipe</h2><p>{{ filteredManagers.length }} résultat{{ filteredManagers.length === 1 ? '' : 's' }}</p></div><button class="secondary-btn" type="button" :disabled="pending" @click="refresh()"><span aria-hidden="true">↻</span> Actualiser</button></div>
      <div class="toolbar">
        <label class="search-field"><span class="sr-only">Rechercher un membre</span><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4.5 4.5"/></svg><input v-model="search" type="search" placeholder="Nom ou adresse e-mail" /></label>
        <label class="filter-label">Rôle<select v-model="roleFilter"><option value="ALL">Tous les rôles</option><option value="ADMIN">Administrateur</option><option value="MANAGER">Responsable</option><option value="EMPLOYEE">Employé</option></select></label>
        <label class="filter-label">État<select v-model="statusFilter"><option value="ALL">Tous les états</option><option value="ACTIVE">Actif</option><option value="PENDING">Invitation en attente</option><option value="DISABLED">Désactivé</option></select></label>
        <label class="filter-label sort-label">Trier<select v-model="sortBy"><option value="name">Nom A à Z</option><option value="newest">Ajout récent</option><option value="oldest">Ajout ancien</option></select></label>
      </div>
      <div v-if="pending" class="loading" role="status"><span class="spinner" aria-hidden="true"></span>Chargement des comptes…</div>
      <div v-else class="table-scroll"><table class="data-table"><thead><tr><th scope="col">MEMBRE</th><th scope="col">RÔLE</th><th scope="col">ÉTAT</th><th scope="col">AJOUTÉ LE</th><th scope="col">ACTIONS</th></tr></thead><tbody>
        <tr v-for="manager in filteredManagers" :key="manager.id">
          <td><div class="member"><span class="member-avatar" aria-hidden="true">{{ initials(manager.name) }}</span><span class="member-copy"><strong>{{ manager.name }}</strong><small>{{ manager.email }}</small></span></div></td>
          <td><select class="role-select" :value="manager.role" :disabled="manager.id === currentUser?.id || busyId === manager.id" :aria-label="`Rôle de ${manager.name}`" @change="requestRoleChange(manager, $event)"><option value="ADMIN">Administrateur</option><option value="MANAGER">Responsable</option><option value="EMPLOYEE">Employé</option></select></td>
          <td><span class="status" :class="statusClass(manager)"><span class="status-dot" aria-hidden="true"></span>{{ statusLabel(manager) }}</span></td>
          <td><time :datetime="manager.createdAt">{{ formatDate(manager.createdAt) }}</time></td>
          <td><div class="row-actions">
            <button v-if="manager.active && !manager.verifiedAt" class="action-link" type="button" :disabled="busyId === manager.id" @click="resendInvitation(manager)">{{ busyId === manager.id ? 'Envoi…' : 'Renvoyer l’invitation' }}</button>
            <button v-if="manager.id !== currentUser?.id" class="action-link" :class="manager.active ? 'danger-action' : 'restore-action'" type="button" :disabled="busyId === manager.id" @click="confirmStatus(manager)">{{ manager.active ? 'Désactiver' : 'Réactiver' }}</button>
            <span v-if="manager.id === currentUser?.id" class="you-label">Vous</span>
          </div></td>
        </tr>
        <tr v-if="!filteredManagers.length"><td colspan="5" class="empty"><span aria-hidden="true">⌕</span><strong>Aucun membre trouvé</strong><small>Modifiez votre recherche ou vos filtres.</small><button v-if="hasFilters" class="clear-filters" type="button" @click="clearFilters">Effacer les filtres</button></td></tr>
      </tbody></table></div>
    </section>

    <section class="roles-note" aria-labelledby="roles-title"><div class="roles-note-heading"><span aria-hidden="true">i</span><h2 id="roles-title">Comprendre les rôles</h2></div><div class="role-grid"><p><strong>Administrateur</strong><span>Gère les comptes et dispose de tous les droits.</span></p><p><strong>Responsable</strong><span>Gère les clients et les documents.</span></p><p><strong>Employé</strong><span>Consulte et modifie les clients, et ajoute des documents.</span></p></div></section>

    <div v-if="confirmation" class="dialog-backdrop" @click.self="confirmation = null" @keydown.esc="confirmation = null">
      <section class="confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="dialog-title" aria-describedby="dialog-description">
        <span class="dialog-icon" :class="{ status: confirmation.kind === 'status', active: confirmation.kind === 'status' && confirmation.active }" aria-hidden="true">{{ confirmation.kind === 'role' ? '↗' : confirmation.active ? '!' : '✓' }}</span>
        <h2 id="dialog-title">{{ dialogTitle }}</h2><p id="dialog-description">{{ dialogDescription }}</p>
        <div class="dialog-actions"><button class="secondary-btn" type="button" :disabled="busyId !== null" @click="confirmation = null">Annuler</button><button class="primary-btn" :class="confirmation.kind === 'status' && confirmation.active ? 'danger-button' : ''" type="button" :disabled="busyId !== null" @click="applyConfirmation">{{ busyId ? 'Mise à jour…' : dialogAction }}</button></div>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
const roleLabels = { ADMIN: 'Administrateur', MANAGER: 'Responsable', EMPLOYEE: 'Employé' } as const
const roleDescriptions = { ADMIN: 'Accès complet, y compris la gestion des comptes.', MANAGER: 'Gestion des clients et des documents.', EMPLOYEE: 'Consultation et modification des clients, ajout de documents.' } as const
interface ManagerRecord { id: string; name: string; email: string; role: 'ADMIN' | 'MANAGER' | 'EMPLOYEE'; active: boolean; verifiedAt: string | null; createdAt: string }
type Confirmation = { kind: 'role'; manager: ManagerRecord; role: ManagerRecord['role'] } | { kind: 'status'; manager: ManagerRecord; active: boolean }
const { data: managers, pending, refresh } = await useFetch<ManagerRecord[]>('/api/managers')
const { public: { appName } } = useRuntimeConfig()
useHead({ title: `Équipe & Gestion des accès | ${appName || 'Gaou Car'}`, htmlAttrs: { lang: 'fr' } })
const managersRefreshRequest = useState<number>('managers-refresh-request', () => 0)
const hasVisitedManagers = useState('managers-page-visited', () => false)
watch(managersRefreshRequest, () => { void refresh() })
onMounted(() => { if (hasVisitedManagers.value) void refresh(); hasVisitedManagers.value = true })
const { user: currentUser } = useUserSession()
const form = reactive({ name: '', email: '', role: 'EMPLOYEE' as ManagerRecord['role'] })
const saving = ref(false); const busyId = ref<string | null>(null); const notice = ref<{ type: 'success' | 'error'; message: string } | null>(null)
const search = ref(''); const roleFilter = ref('ALL'); const statusFilter = ref('ALL'); const sortBy = ref('name')
const confirmation = ref<Confirmation | null>(null)
const hasFilters = computed(() => Boolean(search.value || roleFilter.value !== 'ALL' || statusFilter.value !== 'ALL'))
const filteredManagers = computed(() => (managers.value ?? []).filter((manager) => {
  const query = search.value.trim().toLocaleLowerCase('fr')
  return (!query || `${manager.name} ${manager.email}`.toLocaleLowerCase('fr').includes(query)) &&
    (roleFilter.value === 'ALL' || manager.role === roleFilter.value) &&
    (statusFilter.value === 'ALL' || (statusFilter.value === 'DISABLED' ? !manager.active : statusFilter.value === 'PENDING' ? manager.active && !manager.verifiedAt : manager.active && Boolean(manager.verifiedAt)))
}).sort((a, b) => sortBy.value === 'newest' ? new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime() : sortBy.value === 'oldest' ? new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime() : a.name.localeCompare(b.name, 'fr')))
const dialogTitle = computed(() => confirmation.value?.kind === 'role' ? `Modifier le rôle de ${confirmation.value.manager.name} ?` : confirmation.value?.active ? `Désactiver ${confirmation.value.manager.name} ?` : `Réactiver ${confirmation.value?.manager.name} ?`)
const dialogDescription = computed(() => confirmation.value?.kind === 'role' ? `Cette personne aura le rôle ${roleLabel(confirmation.value.role)}. ${roleDescription(confirmation.value.role)}` : confirmation.value?.active ? 'Cette personne ne pourra plus accéder au back-office Gaou Car. Vous pourrez réactiver son compte plus tard.' : 'Cette personne retrouvera l’accès au back-office Gaou Car avec son rôle actuel.')
const dialogAction = computed(() => confirmation.value?.kind === 'role' ? 'Confirmer le rôle' : confirmation.value?.active ? 'Confirmer la désactivation' : 'Réactiver le compte')
function roleLabel(role: ManagerRecord['role']) { return roleLabels[role] }
function roleDescription(role: ManagerRecord['role']) { return roleDescriptions[role] }
function statusLabel(manager: ManagerRecord) { return !manager.active ? 'Désactivé' : manager.verifiedAt ? 'Actif' : 'Invitation en attente' }
function statusClass(manager: ManagerRecord) { return !manager.active ? 'disabled' : manager.verifiedAt ? 'active' : 'pending' }
function initials(name: string) { return name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join('').toLocaleUpperCase('fr') }
function formatDate(value: string) { return new Intl.DateTimeFormat('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(value)) }
function clearFilters() { search.value = ''; roleFilter.value = 'ALL'; statusFilter.value = 'ALL' }
function setNotice(type: 'success' | 'error', message: string) { notice.value = { type, message } }
function errorText(cause: unknown, fallback: string) { const error = cause as { data?: { statusMessage?: string } }; return error.data?.statusMessage || fallback }
async function invite() {
  saving.value = true; notice.value = null
  try { await $fetch('/api/managers', { method: 'POST', body: form }); form.name = ''; form.email = ''; form.role = 'EMPLOYEE'; await refresh(); setNotice('success', 'Invitation envoyée. Le membre recevra un lien valable 48 heures.') }
  catch (cause: unknown) { setNotice('error', errorText(cause, 'Impossible d’envoyer l’invitation. Vérifiez l’adresse e-mail et réessayez.')) }
  finally { saving.value = false }
}
function requestRoleChange(manager: ManagerRecord, event: Event) {
  const select = event.target as HTMLSelectElement; const role = select.value as ManagerRecord['role']; select.value = manager.role
  if (role !== manager.role) confirmation.value = { kind: 'role', manager, role }
}
function confirmStatus(manager: ManagerRecord) { confirmation.value = { kind: 'status', manager, active: manager.active } }
async function applyConfirmation() {
  const action = confirmation.value
  if (!action) return
  busyId.value = action.manager.id; notice.value = null
  try {
    if (action.kind === 'role') { await $fetch(`/api/managers/${action.manager.id}`, { method: 'PATCH', body: { role: action.role } }); setNotice('success', `Le rôle de ${action.manager.name} est maintenant « ${roleLabel(action.role)} ».`) }
    else { await $fetch(`/api/managers/${action.manager.id}`, { method: 'PATCH', body: { active: !action.active } }); setNotice('success', action.active ? `Le compte de ${action.manager.name} est désactivé.` : `Le compte de ${action.manager.name} est réactivé.`) }
    confirmation.value = null; await refresh()
  } catch (cause: unknown) { confirmation.value = null; setNotice('error', errorText(cause, 'Impossible de mettre à jour ce compte.')) }
  finally { busyId.value = null }
}
async function resendInvitation(manager: ManagerRecord) {
  busyId.value = manager.id; notice.value = null
  try { await $fetch(`/api/managers/${manager.id}`, { method: 'PATCH', body: { resendInvite: true } }); setNotice('success', `Une nouvelle invitation a été envoyée à ${manager.email}.`) }
  catch (cause: unknown) { setNotice('error', errorText(cause, 'Impossible de renvoyer l’invitation.')) }
  finally { busyId.value = null }
}
</script>

<style scoped>
.heading{display:flex;align-items:flex-end;justify-content:space-between;gap:20px;margin-bottom:24px}.team-count{padding:8px 12px;border:1px solid #e5ebe6;border-radius:8px;background:#fff;color:#5f6e65;font-size:13px}.team-count span{color:#26372d;font-weight:700}.invite-panel,.team-panel{padding:21px;margin-bottom:18px}.section-intro{display:flex;align-items:center;gap:12px;margin-bottom:20px}.section-icon{width:37px;height:37px;display:grid;place-items:center;border-radius:10px;background:#fff3cc;color:#8f6500;font-size:23px;font-weight:400}.invite-panel h2,.table-heading h2{margin:0 0 4px;color:#2d3d33;font:700 17px Manrope,sans-serif}.invite-panel p,.table-heading p{margin:0;color:#5f6e65;font-size:13px;line-height:1.5}.invite-form{display:grid;grid-template-columns:minmax(150px,1fr) minmax(190px,1.25fr) minmax(150px,.8fr) auto;gap:13px;align-items:end}.invite-form label,.filter-label{display:grid;gap:7px;color:#44544a;font-size:13px;font-weight:600}.invite-form input,.invite-form select,.filter-label select,.search-field input{width:100%;height:40px;padding:0 11px;border:1px solid #dce4de;border-radius:7px;background:#fff;color:#26372d;font-size:14px;outline:none}.invite-form input::placeholder,.search-field input::placeholder{color:#859188}.invite-form input:focus,.invite-form select:focus,.filter-label select:focus,.search-field:focus-within{border-color:#8f6500;box-shadow:0 0 0 3px #8f650018}.invite-form button{height:40px;white-space:nowrap}.role-hint{margin:13px 0 0 49px!important;color:#5f6e65!important;font-size:12px!important}.role-hint strong{color:#36473c}.table-heading{display:flex;align-items:center;justify-content:space-between;gap:16px}.table-heading p{margin:0}.secondary-btn:disabled,.primary-btn:disabled,.row-actions button:disabled{opacity:.55;cursor:wait}.secondary-btn span{font-size:17px}.toolbar{display:flex;gap:10px;align-items:end;margin:18px 0 13px}.search-field{height:40px;min-width:220px;max-width:360px;flex:1;display:flex;align-items:center;gap:9px;padding:0 11px;border:1px solid #dce4de;border-radius:7px;background:#fff}.search-field svg{width:17px;height:17px;flex:none;fill:none;stroke:#5f6e65;stroke-width:1.7;stroke-linecap:round}.search-field input{height:36px;padding:0;border:0;box-shadow:none!important}.filter-label{min-width:145px}.filter-label select{height:40px}.sort-label{margin-left:auto}.table-scroll{margin:0 -21px -21px;overflow-x:auto}.data-table{table-layout:auto;min-width:760px;white-space:normal}.data-table th{height:39px}.data-table th:nth-child(1){width:29%}.data-table th:nth-child(2){width:18%}.data-table th:nth-child(3){width:19%}.data-table th:nth-child(4){width:15%}.data-table th:nth-child(5){width:19%}.data-table td{height:65px}.member{display:flex;align-items:center;gap:11px}.member-avatar{width:36px;height:36px;flex:none;display:grid;place-items:center;border-radius:50%;background:#edf3ed;color:#315b3b;font-size:12px;font-weight:700}.member-copy{min-width:0;display:grid;gap:3px}.member-copy strong{overflow:hidden;color:#2d3c33;text-overflow:ellipsis;white-space:nowrap}.member-copy small{overflow:hidden;color:#5f6e65;text-overflow:ellipsis;white-space:nowrap}.role-pill{display:inline-flex;padding:5px 9px;border-radius:20px;background:#f0f3f1;color:#46564c;font-size:12px;font-weight:600;white-space:nowrap}.role-pill.admin{background:#fff3cc;color:#805b00}.role-pill.manager{background:#eef3fa;color:#496b91}.role-pill.employee{background:#f0f3f1;color:#46564c}.status{display:inline-flex;align-items:center;gap:7px;min-height:25px;padding:0 9px;border-radius:20px;font-size:12px;font-weight:600;white-space:nowrap}.status-dot{width:7px;height:7px;border-radius:50%;background:currentColor}.status.active{background:#eaf5eb;color:#287a3f}.status.pending{background:#fff5e6;color:#9a6500}.status.disabled{background:#f0f2f1;color:#69766e}.row-actions{display:flex;align-items:center;justify-content:flex-start;gap:10px;flex-wrap:wrap}.action-link{min-height:34px;padding:4px 7px;border:0;border-radius:5px;background:transparent;color:#526158;font-size:12px;font-weight:600;text-align:left}.action-link:hover{background:#f5f7f5;color:#26372d}.danger-action{color:#a13d32}.danger-action:hover{background:#fff1ef;color:#8e2d24}.restore-action{color:#287a3f}.you-label{padding:4px 8px;border-radius:5px;background:#f5f7f5;color:#5f6e65;font-size:12px}.empty{height:190px!important;text-align:center!important}.empty>span,.empty>strong,.empty>small{display:block}.empty>span{margin-bottom:8px;color:#89958d;font-size:25px}.empty>strong{color:#36473c;font-size:14px}.empty>small{margin-top:4px;color:#5f6e65;font-size:13px}.clear-filters{margin-top:12px;padding:6px 10px;border:1px solid #dce4de;border-radius:6px;background:#fff;color:#53645a;font-size:12px}.loading{min-height:170px;display:flex;align-items:center;justify-content:center;gap:10px;color:#5f6e65}.spinner{width:18px;height:18px;border:2px solid #e3e9e4;border-top-color:#8f6500;border-radius:50%;animation:spin .7s linear infinite}@keyframes spin{to{transform:rotate(360deg)}}.roles-note{padding:17px 19px;border:1px solid #f0e2ba;border-radius:10px;background:#fffaf0}.roles-note-heading{display:flex;align-items:center;gap:9px;margin-bottom:12px}.roles-note-heading>span{width:20px;height:20px;display:grid;place-items:center;border-radius:50%;background:#f2dfa9;color:#735100;font-family:serif;font-weight:700}.roles-note h2{margin:0;color:#304a38;font:700 14px Manrope,sans-serif}.role-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:18px}.role-grid p{display:grid;gap:4px;margin:0}.role-grid strong{color:#354b3b;font-size:13px}.role-grid p span{color:#5f6e65;font-size:12px;line-height:1.5}.notice{position:relative;display:flex;justify-content:space-between;align-items:center;gap:12px;margin:-8px 0 17px;padding:12px 14px;border:1px solid transparent;border-radius:8px;font-size:13px}.notice.success{border-color:#cde5d0;background:#edf7ee;color:#256b37}.notice.error{border-color:#f0cfcb;background:#fff1ef;color:#96372d}.notice button{width:28px;height:28px;flex:none;border:0;border-radius:5px;background:transparent;color:inherit;font-size:21px}.notice button:hover{background:#0000000a}.dialog-backdrop{position:fixed;inset:0;z-index:20;display:grid;place-items:center;padding:20px;background:#16231dcc}.confirm-dialog{width:min(100%,430px);padding:25px;border:1px solid #e9eeea;border-radius:13px;background:#fff;box-shadow:0 18px 60px #0003}.dialog-icon{width:39px;height:39px;display:grid;place-items:center;margin-bottom:15px;border-radius:11px;background:#fff3cc;color:#8f6500;font-size:19px;font-weight:700}.dialog-icon.status{background:#fff0ee;color:#a13d32}.dialog-icon.status:not(.active){background:#eaf5eb;color:#287a3f}.confirm-dialog h2{margin:0 0 8px;color:#26372d;font:700 19px Manrope,sans-serif}.confirm-dialog>p{margin:0;color:#5f6e65;font-size:14px;line-height:1.6}.dialog-actions{display:flex;justify-content:flex-end;gap:9px;margin-top:23px}.dialog-actions button{min-height:40px}.danger-button{border-color:#a13d32;background:#a13d32}.danger-button:hover{background:#842e25}.sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
.role-select{min-width:145px;height:36px;padding:0 9px;border:1px solid #dce4de;border-radius:7px;background:#fff;color:#36473c;font-size:13px}.role-select:focus{outline:2px solid #8f6500;outline-offset:1px}.role-select:disabled{background:#f5f7f5;color:#69766e;opacity:.8}
@media(max-width:1050px){.invite-form{grid-template-columns:repeat(2,minmax(0,1fr))}.invite-form button{grid-column:1/-1;justify-self:start}.toolbar{flex-wrap:wrap}.search-field{min-width:240px}.sort-label{margin-left:0}}
@media(max-width:680px){.heading{align-items:flex-start;flex-direction:column;gap:12px}.team-count{align-self:flex-start}.invite-panel,.team-panel{padding:16px}.invite-form{grid-template-columns:1fr}.invite-form button{grid-column:auto;width:100%}.role-hint{margin-left:0!important}.toolbar{display:grid;grid-template-columns:1fr 1fr;align-items:end}.search-field{grid-column:1/-1;max-width:none}.filter-label{min-width:0}.sort-label{margin-left:0}.table-scroll{margin:0 -16px -16px}.role-grid{grid-template-columns:1fr;gap:11px}.table-heading{align-items:flex-start}.table-heading .secondary-btn{min-height:38px}.dialog-actions{flex-direction:column-reverse}.dialog-actions button{width:100%}}
@media(prefers-reduced-motion:reduce){*,*::before,*::after{animation-duration:.01ms!important;animation-iteration-count:1!important;scroll-behavior:auto!important}}
</style>
