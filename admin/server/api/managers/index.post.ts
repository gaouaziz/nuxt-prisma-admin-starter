import { ManagerRole } from '../../generated/prisma/client'
import { prisma } from '../../utils/prisma'
import { createManagerToken, sendManagerLink, requireRole } from '../../utils/manager-auth'

export default defineEventHandler(async (event) => {
  requireRole(event, ['ADMIN'])
  const body = await readBody<{ name?: unknown; email?: unknown; role?: unknown }>(event)
  const name = typeof body?.name === 'string' ? body.name.trim() : ''
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : ''
  const role = body?.role
  if (name.length < 2 || name.length > 120) throw createError({ statusCode: 400, statusMessage: 'Saisissez un nom valide.' })
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw createError({ statusCode: 400, statusMessage: 'Saisissez une adresse e-mail valide.' })
  if (!Object.values(ManagerRole).includes(role as ManagerRole)) throw createError({ statusCode: 400, statusMessage: 'Choisissez un rôle valide.' })
  const manager = await prisma.manager.create({ data: { name, email, role: role as ManagerRole } }).catch((error: unknown) => {
    if (error && typeof error === 'object' && 'code' in error && error.code === 'P2002') {
      throw createError({ statusCode: 409, statusMessage: 'Un compte avec cette adresse e-mail existe déjà.' })
    }
    throw error
  })
  try {
    const token = await createManagerToken(manager.id, 'INVITATION')
    await sendManagerLink(manager.email, manager.name, token, 'INVITATION')
  } catch (error) {
    await prisma.manager.delete({ where: { id: manager.id } })
    throw error
  }
  return { id: manager.id, name: manager.name, email: manager.email, role: manager.role, active: manager.active, verifiedAt: manager.verifiedAt, createdAt: manager.createdAt }
})
