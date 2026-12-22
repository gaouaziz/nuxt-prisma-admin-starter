import { prisma } from '../../../utils/prisma'
import { hashToken } from '../../../utils/manager-auth'

export default defineEventHandler(async (event) => {
  const body = await readBody<{ token?: unknown; password?: unknown }>(event)
  const token = typeof body?.token === 'string' ? body.token : ''
  const password = typeof body?.password === 'string' ? body.password : ''
  if (password.length < 12) throw createError({ statusCode: 400, statusMessage: 'Le mot de passe doit contenir au moins 12 caractères.' })
  const record = await prisma.managerToken.findUnique({ where: { tokenHash: hashToken(token) }, include: { manager: true } })
  if (!record || record.purpose !== 'PASSWORD_RESET' || record.usedAt || record.expiresAt < new Date() || !record.manager.active) {
    throw createError({ statusCode: 400, statusMessage: 'Ce lien de réinitialisation est invalide ou expiré.' })
  }
  await prisma.$transaction([
    prisma.manager.update({ where: { id: record.managerId }, data: { passwordHash: await hashPassword(password), sessionVersion: { increment: 1 } } }),
    prisma.managerToken.update({ where: { id: record.id }, data: { usedAt: new Date() } }),
  ])
  return { success: true }
})
