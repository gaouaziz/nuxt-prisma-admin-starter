import { managerFromSession, type Role } from '../utils/manager-auth'

const privilegedRoles: Role[] = ['ADMIN', 'MANAGER']

export default defineEventHandler(async (event) => {
  if (!event.path.startsWith('/api/') || event.path.startsWith('/api/auth/') || event.path.startsWith('/api/_auth/')) return

  const manager = await managerFromSession(event)
  if (!manager?.active) {
    await clearUserSession(event)
    throw createError({ statusCode: 401, statusMessage: 'Veuillez vous connecter pour continuer.' })
  }
  event.context.manager = manager

  const path = event.path.replace(/\/$/, '')
  const method = event.method.toUpperCase()
  if (path.startsWith('/api/managers')) {
    if (manager.role !== 'ADMIN') throw createError({ statusCode: 403, statusMessage: 'Seuls les administrateurs peuvent gérer les comptes.' })
    return
  }

  if (/^\/api\/clients\/[^/]+\/documents\/[^/]+$/.test(path) && method === 'DELETE') {
    if (!privilegedRoles.includes(manager.role)) throw createError({ statusCode: 403, statusMessage: 'Seuls les administrateurs et responsables peuvent supprimer des documents.' })
  } else if (/^\/api\/clients\/[^/]+\/documents$/.test(path) && method === 'POST') {
    return
  } else if (/^\/api\/clients\/[^/]+$/.test(path) && method === 'DELETE') {
    if (!privilegedRoles.includes(manager.role)) throw createError({ statusCode: 403, statusMessage: 'Seuls les administrateurs et responsables peuvent supprimer des clients.' })
  }
})
