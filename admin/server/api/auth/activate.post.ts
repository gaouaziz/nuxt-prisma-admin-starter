import { prisma } from '../../utils/prisma'
import { hashToken } from '../../utils/manager-auth'

export default defineEventHandler(async (event) => {
  const body = await readBody<{ token?: unknown; password?: unknown }>(event)
  const token = typeof body?.token === 'string' ? body.token : ''
  const password = typeof body?.password === 'string' ? body.password : ''
  if (password.length < 12) throw createError({ statusCode: 400, statusMessage: 'Le mot de passe doit contenir au moins 12 caractères.' })
  const record = await prisma.managerToken.findUnique({ where: { tokenHash: hashToken(token) }, include: { manager: true } })
  if (!record || record.purpose !== 'INVITATION' || record.usedAt || record.expiresAt < new Date() || !record.manager.active) {
    throw createError({ statusCode: 400, statusMessage: 'Ce lien d’invitation est invalide ou expiré.' })
  }
  const passwordHash = await hashPassword(password)
  await prisma.$transaction([
    prisma.manager.update({ where: { id: record.managerId }, data: { passwordHash, verifiedAt: new Date() } }),
    prisma.managerToken.update({ where: { id: record.id }, data: { usedAt: new Date() } }),
  ])
  await setUserSession(event, { user: { id: record.manager.id, name: record.manager.name, email: record.manager.email, role: record.manager.role, sessionVersion: record.manager.sessionVersion } })
  return { success: true }
})
