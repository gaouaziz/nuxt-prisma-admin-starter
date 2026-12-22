import { prisma } from '../../utils/prisma'

export default defineEventHandler(async (event) => {
  const body = await readBody<{ email?: unknown; password?: unknown }>(event)
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : ''
  const password = typeof body?.password === 'string' ? body.password : ''
  const manager = email
    ? await prisma.manager.findUnique({ where: { email } }).catch((error: unknown) => {
        console.error('login db error', error)
        throw error
      })
    : null
  if (!manager?.active || !manager.verifiedAt || !manager.passwordHash || !(await verifyPassword(manager.passwordHash, password))) {
    throw createError({ statusCode: 401, statusMessage: 'Adresse e-mail ou mot de passe invalide.' })
  }
  await setUserSession(event, { user: { id: manager.id, name: manager.name, email: manager.email, role: manager.role, sessionVersion: manager.sessionVersion } })
  return { id: manager.id, name: manager.name, email: manager.email, role: manager.role }
})
