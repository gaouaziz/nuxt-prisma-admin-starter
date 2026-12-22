import { ManagerRole } from '../../generated/prisma/client'
import { prisma } from '../../utils/prisma'
import { createManagerToken, requireRole, sendManagerLink } from '../../utils/manager-auth'

export default defineEventHandler(async (event) => {
  const current = requireRole(event, ['ADMIN'])
  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400, statusMessage: 'Identifiant de compte manquant.' })
  if (id === current.id) throw createError({ statusCode: 400, statusMessage: 'Vous ne pouvez pas modifier votre propre compte ici.' })
  const body = await readBody<{ role?: unknown; active?: unknown; resendInvite?: unknown }>(event)
  const data: { role?: ManagerRole; active?: boolean } = {}
  if (body?.role !== undefined) {
    if (!Object.values(ManagerRole).includes(body.role as ManagerRole)) throw createError({ statusCode: 400, statusMessage: 'Choisissez un rôle valide.' })
    data.role = body.role as ManagerRole
  }
  if (body?.active !== undefined) {
    if (typeof body.active !== 'boolean') throw createError({ statusCode: 400, statusMessage: 'État de compte invalide.' })
    data.active = body.active
  }
  const existing = await prisma.manager.findUnique({ where: { id } })
  if (!existing) throw createError({ statusCode: 404, statusMessage: 'Compte introuvable.' })
  if (body.resendInvite === true) {
    if (!existing.active || existing.verifiedAt) throw createError({ statusCode: 400, statusMessage: 'Ce compte ne nécessite pas de nouvelle invitation.' })
    const token = await createManagerToken(existing.id, 'INVITATION')
    await sendManagerLink(existing.email, existing.name, token, 'INVITATION')
    return { success: true }
  }
  const willBeAdmin = (data.role ?? existing.role) === 'ADMIN'
  const willBeActive = data.active ?? existing.active
  if (existing.role === 'ADMIN' && existing.active && (!willBeAdmin || !willBeActive)) {
    const otherAdmins = await prisma.manager.count({ where: { id: { not: id }, role: 'ADMIN', active: true } })
    if (!otherAdmins) throw createError({ statusCode: 409, statusMessage: 'Le dernier administrateur actif ne peut pas être désactivé ou rétrogradé.' })
  }
  if (data.role !== undefined && data.role !== existing.role || data.active !== undefined && data.active !== existing.active) {
    await prisma.manager.update({ where: { id }, data: { ...data, sessionVersion: { increment: 1 } } })
  }
  return prisma.manager.findUniqueOrThrow({ where: { id }, select: { id: true, name: true, email: true, role: true, active: true, verifiedAt: true, createdAt: true } })
})
